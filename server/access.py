"""Who is calling, whose Groq key pays for it, and how much the shared key allows.

Two paths:
  - BYOK: the request carries X-LLM-Key (plus X-LLM-Provider and optionally
    X-LLM-Model / X-LLM-Base-URL). That key is used for this request only and is
    never stored or logged. No quota applies.
  - Shared: no key header. The server's GROQ_API_KEY is used. Visitors get one free
    input per window, then must sign in; signed-in people share a daily budget and are
    then told this is a beta. Usage is stored in the database so it survives restarts.
"""
import asyncio
import os
import threading
import time
from contextvars import ContextVar
from fastapi import HTTPException, Request
from sqlalchemy import delete, select
from auth import optional_user
from db import SessionLocal, UsageEvent
from providers import LLMConfig, ProviderError, build_config

# The person's own provider settings for the request being handled. asyncio.to_thread
# copies the context, so agents running in worker threads see it too.
user_llm: ContextVar[LLMConfig | None] = ContextVar("user_llm", default=None)
# The usage event charged for the request being handled, so it can be refunded if we fail.
_charged_event: ContextVar[int | None] = ContextVar("charged_event", default=None)

# Visitors without an account get this many full inputs per window, then must sign in.
ANON_FREE_INPUTS = int(os.getenv("ANON_FREE_INPUTS", "1"))
# Small follow-ups (finding a paper, debate practice) a visitor can do around that input.
ANON_LIGHT_BUDGET = int(os.getenv("ANON_LIGHT_BUDGET", "6"))
# Signed-in people share a daily budget; this is the beta rate limit.
SIGNED_IN_DAILY_BUDGET = int(os.getenv("FREE_DAILY_BUDGET", "30"))
WINDOW_SECONDS = 24 * 60 * 60

# Rough relative LLM cost of each endpoint, and whether it counts as a full input.
COST_ANALYZE = 5
COST_IDENTIFY = 1
COST_TOPIC = 1
COST_DEBATE_QUESTIONS = 2
COST_DEBATE_EVALUATE = 1
INPUT, LIGHT = "input", "light"


class LLMKeyError(Exception):
    """The person's own provider settings (key, model, plan) were rejected. The message is shown to them."""

    def __init__(self, message: str, status_code: int = 401):
        super().__init__(message)
        self.status_code = status_code


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


_lock = threading.Lock()


def _usage(session, who: str, since: float) -> tuple[int, int, float | None]:
    """(full inputs, total points, oldest event time) for `who` since `since`."""
    rows = session.execute(
        select(UsageEvent.kind, UsageEvent.cost, UsageEvent.at).where(UsageEvent.who == who, UsageEvent.at > since)
    ).all()
    inputs = sum(1 for kind, _, _ in rows if kind == INPUT)
    points = sum(cost for _, cost, _ in rows)
    oldest = min((at for _, _, at in rows), default=None)
    return inputs, points, oldest


def _charge(who: str, signed_in: bool, kind: str, cost: int) -> tuple[str, int] | int:
    """Record the call and return its event id, or return ("sign_in" | "beta", retry_seconds) if it isn't allowed."""
    now = time.time()
    since = now - WINDOW_SECONDS
    with _lock, SessionLocal() as session:
        session.execute(delete(UsageEvent).where(UsageEvent.at < now - 2 * WINDOW_SECONDS))
        inputs, points, oldest = _usage(session, who, since)
        retry = max(1, int((oldest or now) + WINDOW_SECONDS - now))
        if signed_in:
            if points + cost > SIGNED_IN_DAILY_BUDGET:
                return "beta", retry
        elif kind == INPUT:
            if inputs >= ANON_FREE_INPUTS:
                return "sign_in", retry
        else:
            light_points = sum(
                c for k, c in session.execute(
                    select(UsageEvent.kind, UsageEvent.cost).where(UsageEvent.who == who, UsageEvent.at > since)
                ).all() if k == LIGHT
            )
            if light_points + cost > ANON_LIGHT_BUDGET:
                return "sign_in", retry
        event = UsageEvent(who=who, kind=kind, cost=cost, at=now)
        session.add(event)
        session.commit()
        return event.id


def refund_usage() -> None:
    """Give back this request's free try (it failed for a reason that isn't the person's doing)."""
    event_id = _charged_event.get()
    if event_id is None:
        return
    _charged_event.set(None)
    with SessionLocal() as session:
        session.execute(delete(UsageEvent).where(UsageEvent.id == event_id))
        session.commit()


async def bind_user_llm(request: Request) -> LLMConfig | None:
    """Bind the request's own provider settings (if any) for the agents to pick up."""
    h = request.headers
    key = (h.get("x-llm-key") or "").strip()
    if not key:
        user_llm.set(None)
        return None
    try:
        # DNS lookups for custom URLs block, so keep them off the event loop.
        config = await asyncio.to_thread(
            build_config, (h.get("x-llm-provider") or "").strip(), key, h.get("x-llm-model"), h.get("x-llm-base-url"),
        )
    except ProviderError as e:
        raise HTTPException(status_code=400, detail=str(e))
    user_llm.set(config)
    return config


def llm_access(cost: int, kind: str = INPUT):
    """FastAPI dependency factory: bind the caller's own key, or enforce the shared-key limits.

    - own key (BYOK): no limits, they pay for it.
    - signed in: a daily budget; past it they're told this is a beta.
    - visitor: ANON_FREE_INPUTS full inputs, then they must sign in.
    """

    # async on purpose: a sync dependency runs in a worker thread with a copied
    # context, so the ContextVar it sets would never reach the endpoint.
    async def dependency(request: Request):
        if await bind_user_llm(request):
            return
        user_id = optional_user(request.headers.get("authorization"))
        who = f"user:{user_id}" if user_id else f"ip:{client_ip(request)}"
        denied = await asyncio.to_thread(_charge, who, user_id is not None, kind, cost)
        if isinstance(denied, int):
            _charged_event.set(denied)
            return
        reason, retry_after = denied
        hours = max(1, round(retry_after / 3600))
        if reason == "sign_in":
            raise HTTPException(
                status_code=401,
                detail=(
                    "Sign in (top right) to keep using Philocontext. Your first analysis is free. "
                    "Or add your own API key, several providers have free plans."
                ),
                headers={"Retry-After": str(retry_after)},
            )
        raise HTTPException(
            status_code=429,
            detail=(
                "Philocontext is a beta version, so free usage is limited, and you've used today's share. "
                f"Try again in about {hours}h, or add your own API key (top right) to keep going."
            ),
            headers={"Retry-After": str(retry_after)},
        )

    return dependency
