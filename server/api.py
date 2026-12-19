import asyncio
import os
import traceback
from dotenv import load_dotenv

# Before the local imports: access, auth and db read their settings when imported.
load_dotenv()

from fastapi import Depends, FastAPI, Request, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from access import (
    COST_ANALYZE, COST_DEBATE_EVALUATE, COST_DEBATE_QUESTIONS, COST_IDENTIFY, COST_TOPIC,
    LLMKeyError, bind_user_key, llm_access,
)
from accounts import router as accounts_router
from agents.base_agent import BaseAgent
from db import init_db
from orchestrator import PhilosophyAnalyzer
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


@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    # The client reads {"error": ...} everywhere; keep HTTPException consistent with that.
    return JSONResponse(status_code=exc.status_code, content={"error": exc.detail}, headers=exc.headers)


def error_response(e: Exception) -> JSONResponse:
    """A rejected user key is the caller's problem (401); anything else is ours."""
    if isinstance(e, LLMKeyError):
        return JSONResponse(status_code=401, content={"error": str(e)})
    traceback.print_exc()
    return JSONResponse(status_code=500, content={"error": str(e)})


@app.post("/api/analyze", dependencies=[Depends(llm_access(COST_ANALYZE))])
async def analyze_pdf(
    file: UploadFile = File(...),
    start_page: int | None = Form(None),
    end_page: int | None = Form(None),
):
    filename_lower = file.filename.lower() if file.filename else ""
    if not filename_lower.endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(status_code=400, detail="Only PDF and image files (.pdf, .png, .jpg, .jpeg, .webp) allowed")

    temp_path = f"temp_{file.filename.replace(' ', '_')}"

    try:
        content = await file.read()
        with open(temp_path, "wb") as buffer:
            buffer.write(content)

        result = await analyzer.analyze_paper(temp_path, start_page=start_page, end_page=end_page)
        return result.model_dump()

    except Exception as e:
        return error_response(e)
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/api/detect-chapters")
async def detect_chapters(file: UploadFile = File(...)):
    filename_lower = file.filename.lower() if file.filename else ""
    if not filename_lower.endswith(".pdf"):
        return ChapterDetectionResult(chapters=[], total_pages=0, source="none", show_picker=False).model_dump()

    temp_path = f"temp_{file.filename.replace(' ', '_')}"

    try:
        content = await file.read()
        with open(temp_path, "wb") as buffer:
            buffer.write(content)

        result = await analyzer.detect_chapters(temp_path)
        return result.model_dump()

    except Exception as e:
        return error_response(e)
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/api/identify-paper", dependencies=[Depends(llm_access(COST_IDENTIFY))])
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


@app.post("/api/analyze-identified", dependencies=[Depends(llm_access(COST_ANALYZE))])
async def analyze_identified(req: AnalyzeCandidateRequest):
    try:
        packet = await analyzer.analyze_identified_paper(req.author, req.work, req.period)
        return packet.model_dump()
    except Exception as e:
        return error_response(e)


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


@app.post("/api/debate/questions", dependencies=[Depends(llm_access(COST_DEBATE_QUESTIONS))])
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


@app.post("/api/debate/evaluate", dependencies=[Depends(llm_access(COST_DEBATE_EVALUATE))])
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


@app.post("/api/validate-key")
async def validate_key(request: Request):
    """Checks the X-Groq-Key header with one tiny call. Never spends the shared budget."""
    if not bind_user_key(request):
        return JSONResponse(status_code=400, content={"error": "No API key provided."})
    try:
        await asyncio.to_thread(_probe_key)
        return {"valid": True}
    except LLMKeyError as e:
        return JSONResponse(status_code=401, content={"error": str(e)})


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
