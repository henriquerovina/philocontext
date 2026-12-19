"""Storage for signed-in users' saved studies.

SQLite by default so local dev needs nothing; set DATABASE_URL (Postgres) in production.
"""
import os
from sqlalchemy import JSON, String, create_engine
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


def init_db() -> None:
    Base.metadata.create_all(engine)


def get_session():
    with SessionLocal() as session:
        yield session


__all__ = ["Base", "CompilationRow", "Session", "StudyRow", "SessionLocal", "engine", "get_session", "init_db"]
