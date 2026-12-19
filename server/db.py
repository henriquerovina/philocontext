"""Storage for signed-in users' saved studies.

SQLite by default so local dev needs nothing; set DATABASE_URL (Postgres) in production.
"""
import os
from sqlalchemy import JSON, Float, Integer, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "sqlite:///./philocontext.db")
    # Render hands out postgres:// URLs; SQLAlchemy wants an explicit driver.
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


engine = create_engine(_database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class StudyRow(Base):
    __tablename__ = "studies"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    # Google's stable account id ("sub"); the only thing we keep about the person.
    user_id: Mapped[str] = mapped_column(String(64), index=True)
    title: Mapped[str] = mapped_column(String(500))
    author: Mapped[str] = mapped_column(String(300))
    work: Mapped[str] = mapped_column(String(300))
    saved_at: Mapped[str] = mapped_column(String(40))
    concepts: Mapped[list] = mapped_column(JSON)


class CompilationRow(Base):
    __tablename__ = "compilations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[str] = mapped_column(String(40))
    study_ids: Mapped[list] = mapped_column(JSON)


class UsageEvent(Base):
    """One charge against the shared key. Persisted so limits survive restarts and redeploys."""
    __tablename__ = "usage_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # "ip:<address>" for visitors, "user:<google sub>" for signed-in people.
    who: Mapped[str] = mapped_column(String(80), index=True)
    kind: Mapped[str] = mapped_column(String(10))  # "input" or "light"
    cost: Mapped[int] = mapped_column(Integer)
    at: Mapped[float] = mapped_column(Float, index=True)


class AnalysisCache(Base):
    """A finished find-by-name analysis, shared by everyone who asks for the same reading.

    Only complete results made with the shared key go in, and never anything from an upload.
    """
    __tablename__ = "analysis_cache"

    # "<surname>|<normalized title>", see analysis_cache.make_key
    key: Mapped[str] = mapped_column(String(300), primary_key=True)
    result: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[float] = mapped_column(Float, index=True)
    hits: Mapped[int] = mapped_column(Integer, default=0)


def init_db() -> None:
    Base.metadata.create_all(engine)


def get_session():
    with SessionLocal() as session:
        yield session


__all__ = ["AnalysisCache", "Base", "CompilationRow", "Session", "StudyRow", "SessionLocal", "UsageEvent", "engine", "get_session", "init_db"]
