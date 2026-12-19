"""Shared cache for find-by-name analyses, so popular readings are generated once.

Uploaded papers never go through here: they're the user's own documents.
"""
import os
import re
import time
import unicodedata

from db import AnalysisCache, SessionLocal

CACHE_DAYS = int(os.getenv("ANALYSIS_CACHE_DAYS", "90"))

_STOPWORDS = {"the", "a", "an", "of", "for", "to", "and", "on", "in"}


def _words(text: str) -> list[str]:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", plain.lower()).split()


def make_key(author: str, work: str) -> str | None:
    """Surname + title without articles, so "Groundwork of/for the Metaphysics of Morals" collide."""
    author_words = _words(author)
    title_words = [w for w in _words(work) if w not in _STOPWORDS]
    if not author_words or not title_words:
        return None
    return f"{author_words[-1]}|{' '.join(title_words)}"[:300]


def get(key: str | None) -> dict | None:
    if not key:
        return None
    with SessionLocal() as session:
        row = session.get(AnalysisCache, key)
        if row is None:
            return None
        if time.time() - row.created_at > CACHE_DAYS * 86400:
            session.delete(row)
            session.commit()
            return None
        row.hits = (row.hits or 0) + 1
        session.commit()
        return row.result


def put(key: str | None, result: dict) -> None:
    if not key:
        return
    with SessionLocal() as session:
        session.merge(AnalysisCache(key=key, result=result, created_at=time.time(), hits=0))
        session.commit()
