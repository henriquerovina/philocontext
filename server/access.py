"""Who is calling, whose Groq key pays for it, and how much the shared key allows.

Two paths:
  - BYOK: the request carries X-Groq-Key. That key is used for this request only
    and is never stored or logged. No quota applies.
  - Shared: no key header. The server's GROQ_API_KEY is used, and each client
    spends from a daily budget (in-memory, resets on restart).
"""
import os
import threading
import time
from contextvars import ContextVar
from fastapi import HTTPException, Request

USER_KEY_HEADER = "X-Groq-Key"

# The key for the request being handled. asyncio.to_thread copies the context,
# so agents running in worker threads see it too.
user_api_key: ContextVar[str | None] = ContextVar("user_api_key", default=None)

FREE_DAILY_BUDGET = int(os.getenv("FREE_DAILY_BUDGET", "30"))
WINDOW_SECONDS = 24 * 60 * 60

# Rough relative LLM cost of each endpoint.
COST_ANALYZE = 5
COST_IDENTIFY = 1
COST_TOPIC = 1
COST_DEBATE_QUESTIONS = 2
COST_DEBATE_EVALUATE = 1


class LLMKeyError(Exception):
    """The user-supplied Groq key was rejected."""


def client_id(request: Request) -> str:
    """Identity the shared quota is charged to.

    This is the single seam for accounts: once Google sign-in exists, return
    the user id here (e.g. f"user:{sub}") and the quota follows the person
    instead of the IP.
    """
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return f"ip:{forwarded.split(',')[0].strip()}"
    return f"ip:{request.client.host if request.client else 'unknown'}"


class _Budget:
    def __init__(self):
        self._lock = threading.Lock()
        self._spent: dict[str, list[tuple[float, int]]] = {}

    def charge(self, who: str, cost: int) -> int | None:
        """Spend `cost` and return None, or return seconds until it fits."""
        now = time.time()
        with self._lock:
            entries = [(t, c) for t, c in self._spent.get(who, []) if now - t < WINDOW_SECONDS]
            used = sum(c for _, c in entries)
            if used + cost > FREE_DAILY_BUDGET:
                self._spent[who] = entries
                oldest = entries[0][0] if entries else now
                return max(1, int(oldest + WINDOW_SECONDS - now))
            entries.append((now, cost))
            self._spent[who] = entries
            return None


_budget = _Budget()


def bind_user_key(request: Request) -> str | None:
    """Bind the request's X-Groq-Key (if any) for the agents to pick up."""
    key = (request.headers.get(USER_KEY_HEADER) or "").strip() or None
    user_api_key.set(key)
    return key


def llm_access(cost: int):
    """FastAPI dependency factory: bind the caller's key, or charge the shared budget."""

    # async on purpose: a sync dependency runs in a worker thread with a copied
    # context, so the ContextVar it sets would never reach the endpoint.
    async def dependency(request: Request):
        if bind_user_key(request):
            return
        retry_after = _budget.charge(client_id(request), cost)
        if retry_after is not None:
            hours = max(1, round(retry_after / 3600))
            raise HTTPException(
                status_code=429,
                detail=(
                    "You've used today's free analyses. Add your own Groq API key "
                    f"(top right) to keep going, or try again in about {hours}h."
                ),
                headers={"Retry-After": str(retry_after)},
            )

    return dependency
