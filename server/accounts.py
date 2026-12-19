"""Sign-in and the signed-in user's saved studies and compilations."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from auth import current_user, issue_session, verify_google_credential
from db import CompilationRow, StudyRow, get_session

router = APIRouter()

MAX_STUDIES = 500
MAX_COMPILATIONS = 200


class CamelModel(BaseModel):
    """camelCase on the wire so it matches the front-end's SavedStudy/StudyCompilation."""
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ConceptIn(BaseModel):
    concept: str = Field(max_length=500)
    definition: str = Field(max_length=4000)
    stakes: str = Field(max_length=4000)
    exam_trap: str = Field(max_length=4000)
    source_quotes: list[str] = Field(default_factory=list, max_length=20)


class StudyIn(CamelModel):
    id: str | None = Field(default=None, max_length=64)
    title: str = Field(max_length=500)
    author: str = Field(max_length=300)
    work: str = Field(max_length=300)
    saved_at: str | None = Field(default=None, max_length=40)
    concepts: list[ConceptIn] = Field(max_length=100)


class StudyOut(CamelModel):
    id: str
    title: str
    author: str
    work: str
    saved_at: str
    concepts: list[dict]


class CompilationIn(CamelModel):
    id: str | None = Field(default=None, max_length=64)
    name: str = Field(min_length=1, max_length=300)
    created_at: str | None = Field(default=None, max_length=40)
    study_ids: list[str] = Field(max_length=MAX_STUDIES)


class CompilationOut(CamelModel):
    id: str
    name: str
    created_at: str
    study_ids: list[str]


class Library(CamelModel):
    studies: list[StudyOut]
    compilations: list[CompilationOut]


class ImportIn(CamelModel):
    studies: list[StudyIn] = Field(max_length=MAX_STUDIES)
    compilations: list[CompilationIn] = Field(max_length=MAX_COMPILATIONS)


class GoogleCredential(BaseModel):
    credential: str


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _study_out(row: StudyRow) -> StudyOut:
    return StudyOut(id=row.id, title=row.title, author=row.author, work=row.work, saved_at=row.saved_at, concepts=row.concepts)


def _compilation_out(row: CompilationRow) -> CompilationOut:
    return CompilationOut(id=row.id, name=row.name, created_at=row.created_at, study_ids=row.study_ids)


def _count(session: Session, model, user_id: str) -> int:
    return len(session.scalars(select(model.id).where(model.user_id == user_id)).all())


def _owned_ids(session: Session, user_id: str) -> set[str]:
    return set(session.scalars(select(StudyRow.id).where(StudyRow.user_id == user_id)).all())


def _new_id(session: Session, model, user_id: str, wanted: str | None) -> str:
    """Keep a client-chosen id unless somebody else already owns it."""
    if wanted:
        existing = session.get(model, wanted)
        if existing is None:
            return wanted
        if existing.user_id == user_id:
            return wanted
    return str(uuid.uuid4())


@router.post("/api/auth/google")
def google_sign_in(body: GoogleCredential):
    try:
        claims = verify_google_credential(body.credential)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except ValueError:
        raise HTTPException(status_code=401, detail="Google sign-in could not be verified.")
    return {
        "token": issue_session(claims),
        "user": {"name": claims.get("name"), "email": claims.get("email"), "picture": claims.get("picture")},
    }


@router.get("/api/library")
def get_library(user_id: str = Depends(current_user), session: Session = Depends(get_session)) -> Library:
    studies = session.scalars(select(StudyRow).where(StudyRow.user_id == user_id).order_by(StudyRow.saved_at.desc())).all()
    compilations = session.scalars(
        select(CompilationRow).where(CompilationRow.user_id == user_id).order_by(CompilationRow.created_at.desc())
    ).all()
    return Library(studies=[_study_out(s) for s in studies], compilations=[_compilation_out(c) for c in compilations])


@router.post("/api/studies")
def create_study(body: StudyIn, user_id: str = Depends(current_user), session: Session = Depends(get_session)) -> StudyOut:
    if _count(session, StudyRow, user_id) >= MAX_STUDIES:
        raise HTTPException(status_code=400, detail="You've reached the limit of saved studies. Delete some to save more.")
    row = StudyRow(
        id=_new_id(session, StudyRow, user_id, body.id),
        user_id=user_id,
        title=body.title,
        author=body.author,
        work=body.work,
        saved_at=body.saved_at or _now(),
        concepts=[c.model_dump() for c in body.concepts],
    )
    session.merge(row)
    session.commit()
    return _study_out(row)


@router.delete("/api/studies/{study_id}")
def delete_study(study_id: str, user_id: str = Depends(current_user), session: Session = Depends(get_session)):
    session.execute(delete(StudyRow).where(StudyRow.id == study_id, StudyRow.user_id == user_id))
    for compilation in session.scalars(select(CompilationRow).where(CompilationRow.user_id == user_id)).all():
        if study_id in compilation.study_ids:
            compilation.study_ids = [i for i in compilation.study_ids if i != study_id]
    session.commit()
    return {"ok": True}


@router.post("/api/compilations")
def create_compilation(body: CompilationIn, user_id: str = Depends(current_user), session: Session = Depends(get_session)) -> CompilationOut:
    if _count(session, CompilationRow, user_id) >= MAX_COMPILATIONS:
        raise HTTPException(status_code=400, detail="You've reached the limit of compilations. Delete some to add more.")
    owned = _owned_ids(session, user_id)
    row = CompilationRow(
        id=_new_id(session, CompilationRow, user_id, body.id),
        user_id=user_id,
        name=body.name,
        created_at=body.created_at or _now(),
        study_ids=list(dict.fromkeys(i for i in body.study_ids if i in owned)),
    )
    session.merge(row)
    session.commit()
    return _compilation_out(row)


@router.delete("/api/compilations/{compilation_id}")
def delete_compilation(compilation_id: str, user_id: str = Depends(current_user), session: Session = Depends(get_session)):
    session.execute(delete(CompilationRow).where(CompilationRow.id == compilation_id, CompilationRow.user_id == user_id))
    session.commit()
    return {"ok": True}


@router.post("/api/library/import")
def import_library(body: ImportIn, user_id: str = Depends(current_user), session: Session = Depends(get_session)) -> Library:
    """Move a browser's local studies into the account. Safe to repeat: known ids are kept, not duplicated."""
    if _count(session, StudyRow, user_id) + len(body.studies) > MAX_STUDIES:
        raise HTTPException(status_code=400, detail="Importing would exceed the saved-studies limit.")
    if _count(session, CompilationRow, user_id) + len(body.compilations) > MAX_COMPILATIONS:
        raise HTTPException(status_code=400, detail="Importing would exceed the compilations limit.")

    remap: dict[str, str] = {}
    for study in body.studies:
        new_id = _new_id(session, StudyRow, user_id, study.id)
        if study.id:
            remap[study.id] = new_id
        if session.get(StudyRow, new_id) is not None:
            continue
        session.add(StudyRow(
            id=new_id, user_id=user_id, title=study.title, author=study.author, work=study.work,
            saved_at=study.saved_at or _now(), concepts=[c.model_dump() for c in study.concepts],
        ))
    session.flush()

    owned = _owned_ids(session, user_id)
    for compilation in body.compilations:
        new_id = _new_id(session, CompilationRow, user_id, compilation.id)
        if session.get(CompilationRow, new_id) is not None:
            continue
        ids = [remap.get(i, i) for i in compilation.study_ids]
        session.add(CompilationRow(
            id=new_id, user_id=user_id, name=compilation.name, created_at=compilation.created_at or _now(),
            study_ids=list(dict.fromkeys(i for i in ids if i in owned)),
        ))
    session.commit()
    return get_library(user_id, session)
