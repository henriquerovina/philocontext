"""Optional Google sign-in.

The browser gets a Google ID token, we verify it once, then hand back our own
longer-lived session token so people aren't asked to sign in again every hour.
"""
import os
import secrets
import time
import jwt
from fastapi import Header, HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
SESSION_DAYS = 30

# Without a configured secret, sessions simply don't survive a restart.
_SESSION_SECRET = os.getenv("SESSION_SECRET") or secrets.token_urlsafe(32)


def verify_google_credential(credential: str) -> dict:
    """Returns the verified Google claims, or raises ValueError."""
    if not GOOGLE_CLIENT_ID:
        raise RuntimeError("Google sign-in is not configured.")
    return id_token.verify_oauth2_token(credential, google_requests.Request(), GOOGLE_CLIENT_ID)


def issue_session(claims: dict) -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": claims["sub"], "iat": now, "exp": now + SESSION_DAYS * 86400},
        _SESSION_SECRET,
        algorithm="HS256",
    )


def current_user(authorization: str | None = Header(None)) -> str:
    """Dependency for routes that need an account. Returns the user id."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Sign in to use your saved studies.")
    try:
        payload = jwt.decode(authorization[7:], _SESSION_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Your session expired. Please sign in again.")
    return payload["sub"]


def optional_user(authorization: str | None) -> str | None:
    """The signed-in user id from an Authorization header, or None for visitors and bad tokens."""
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    try:
        return jwt.decode(authorization[7:], _SESSION_SECRET, algorithms=["HS256"])["sub"]
    except (jwt.PyJWTError, KeyError):
        return None
