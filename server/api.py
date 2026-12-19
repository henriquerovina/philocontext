import asyncio
import os
import tempfile
import traceback
from dotenv import load_dotenv

# Before the local imports: access, auth and db read their settings when imported.
load_dotenv()

from fastapi import Depends, FastAPI, Request, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from access import (
    COST_ANALYZE, COST_DEBATE_EVALUATE, COST_DEBATE_QUESTIONS, COST_IDENTIFY, COST_TOPIC, LIGHT,
    LLMKeyError, bind_user_llm, llm_access, refund_usage, user_llm,
)
import analysis_cache
from accounts import router as accounts_router
from agents.base_agent import BaseAgent
from db import init_db
from providers import public_catalog
from config import MAX_UPLOAD_BYTES, MAX_UPLOAD_MB
from orchestrator import PhilosophyAnalyzer, is_complete_analysis
from agents.debate_agent import DebateAgent
from models import IdentifyPaperRequest, AnalyzeCandidateRequest, TopicViewRequest, DebateQuestionsRequest, EvaluateAnswerRequest, DebateQuestion, ChapterDetectionResult

app = FastAPI()

# Comma-separated list of front-end origins in production; "*" only for local dev.
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=ALLOWED_ORIGINS != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()
app.include_router(accounts_router)

analyzer = PhilosophyAnalyzer()
debate_agent = DebateAgent()


ALLOWED_EXTENSIONS = (".pdf", ".png", ".jpg", ".jpeg", ".webp")


def reject_oversized(request: Request) -> None:
    """Dependency: refuse a too-large upload from its declared size, before it costs the caller a free try."""
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > MAX_UPLOAD_BYTES + 64 * 1024:
        raise HTTPException(status_code=413, detail=_too_large())


def _too_large() -> str:
    return f"That file is too large. Philocontext is in beta, so uploads are limited to {MAX_UPLOAD_MB} MB. Try a smaller file or a page range."


async def save_upload(file: UploadFile, allowed: tuple[str, ...]) -> str:
    """Validate the upload and write it to a private temp file; returns its path.

    Reads in chunks and stops at MAX_UPLOAD_MB, so an oversized file is rejected
    without being held in memory. The client's filename only picks the extension.
    """
    name = (file.filename or "").lower()
    if not name.endswith(allowed):
        refund_usage()
        raise HTTPException(status_code=400, detail="Only PDF and image files (.pdf, .png, .jpg, .jpeg, .webp) allowed")
    handle = tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(name)[1])
    try:
        size = 0
        with handle:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail=_too_large())
                handle.write(chunk)
    except BaseException:
        os.remove(handle.name)
        refund_usage()
        raise
    return handle.name


@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    # The client reads {"error": ...} everywhere; keep HTTPException consistent with that.
    return JSONResponse(status_code=exc.status_code, content={"error": exc.detail}, headers=exc.headers)


def error_response(e: Exception) -> JSONResponse:
    """A rejected user key or plan is the caller's problem (4xx); anything else is ours.

    Either way the request produced nothing, so it doesn't use up a free try."""
    refund_usage()
    if isinstance(e, LLMKeyError):
        return JSONResponse(status_code=e.status_code, content={"error": str(e)})
    traceback.print_exc()
    return JSONResponse(status_code=500, content={"error": str(e)})


@app.post("/api/analyze", dependencies=[Depends(reject_oversized), Depends(llm_access(COST_ANALYZE))])
async def analyze_pdf(
    file: UploadFile = File(...),
    start_page: int | None = Form(None),
    end_page: int | None = Form(None),
):
    temp_path = await save_upload(file, ALLOWED_EXTENSIONS)

    try:
        result = await analyzer.analyze_paper(temp_path, start_page=start_page, end_page=end_page)
        return result.model_dump()

    except Exception as e:
        return error_response(e)
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/api/detect-chapters", dependencies=[Depends(reject_oversized)])
async def detect_chapters(file: UploadFile = File(...)):
    if not (file.filename or "").lower().endswith(".pdf"):
        return ChapterDetectionResult(chapters=[], total_pages=0, source="none", show_picker=False).model_dump()

    temp_path = await save_upload(file, (".pdf",))

    try:
        result = await analyzer.detect_chapters(temp_path)
        return result.model_dump()

    except Exception as e:
        return error_response(e)
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/api/identify-paper", dependencies=[Depends(llm_access(COST_IDENTIFY, LIGHT))])
async def identify_paper(req: IdentifyPaperRequest):
    try:
        if not req.description.strip():
            return JSONResponse(
                status_code=400,
                content={"error": "Please provide a description of the paper."}
            )
        res = await analyzer.identify_paper(req.description)
        return res
    except Exception as e:
        return error_response(e)


_charge_for_analysis = llm_access(COST_ANALYZE)


@app.post("/api/analyze-identified")
async def analyze_identified(req: AnalyzeCandidateRequest, request: Request):
    """Find-by-name analysis. Popular readings are asked for again and again, so finished results
    are shared: a cache hit costs nobody anything, so it skips the limits and the charge."""
    key = analysis_cache.make_key(req.author, req.work)
    cached = await asyncio.to_thread(analysis_cache.get, key)
    if cached is not None:
        return {**cached, "cached": True}

    # Same checks the other endpoints get from a dependency; here they run only on a miss.
    await _charge_for_analysis(request)

    try:
        packet = await analyzer.analyze_identified_paper(req.author, req.work, req.period)
        result = packet.model_dump()
    except Exception as e:
        return error_response(e)

    # Only complete results made with our own key are shared: a half-failed run, or one from
    # somebody's weaker model, must not be served to everyone else.
    if user_llm.get() is None and is_complete_analysis(result):
        try:
            await asyncio.to_thread(analysis_cache.put, key, result)
        except Exception:
            traceback.print_exc()  # caching is best-effort; the user still gets their analysis
    return result


@app.post("/api/topic-view", dependencies=[Depends(llm_access(COST_TOPIC))])
async def topic_view(req: TopicViewRequest):
    try:
        if not req.philosopher.strip() or not req.topic.strip():
            return JSONResponse(
                status_code=400,
                content={"error": "Please provide both a philosopher and a topic."}
            )
        view = await analyzer.get_topic_view(req.philosopher.strip(), req.topic.strip())
        return view.model_dump()
    except Exception as e:
        return error_response(e)


@app.post("/api/debate/questions", dependencies=[Depends(llm_access(COST_DEBATE_QUESTIONS, LIGHT))])
async def debate_questions(req: DebateQuestionsRequest):
    try:
        result = await asyncio.to_thread(
            debate_agent.generate_questions,
            req.metadata,
            req.raw_text,
            req.study_guide_concepts,
            req.count,
        )
        return result
    except Exception as e:
        return error_response(e)


@app.post("/api/debate/evaluate", dependencies=[Depends(llm_access(COST_DEBATE_EVALUATE, LIGHT))])
async def debate_evaluate(req: EvaluateAnswerRequest):
    try:
        result = await asyncio.to_thread(
            debate_agent.evaluate_answer,
            req.question.model_dump(),
            req.user_answer,
            req.metadata,
        )
        return result
    except Exception as e:
        return error_response(e)


@app.get("/api/providers")
async def providers():
    return {"providers": public_catalog()}


@app.post("/api/validate-key")
async def validate_key(request: Request):
    """Checks the caller's own provider settings with one tiny call. Never spends the shared budget."""
    if not await bind_user_llm(request):
        return JSONResponse(status_code=400, content={"error": "No API key provided."})
    try:
        await asyncio.to_thread(_probe_key)
        return {"valid": True}
    except LLMKeyError as e:
        return JSONResponse(status_code=e.status_code, content={"error": str(e)})
    except Exception as e:
        return JSONResponse(status_code=502, content={"error": f"The provider returned an error: {str(e)[:300]}"})


class _KeyProbe(BaseAgent):
    def process(self, *args, **kwargs):
        return self.call_llm("Reply with OK.", "OK", max_completion_tokens=16)


def _probe_key():
    result = _KeyProbe().process()
    if result.startswith("Agent Error"):
        raise Exception(result)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
