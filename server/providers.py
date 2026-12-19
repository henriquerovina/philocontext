"""LLM providers a person can bring their own key for.

Everything speaks the OpenAI-compatible chat API, so a provider is just a base URL,
a default model and a couple of quirks. `custom` lets people point at any other
OpenAI-compatible endpoint, with a guard against aiming the server at internal addresses.
"""
import hashlib
import ipaddress
import re
import socket
import threading
import time
from dataclasses import dataclass
from urllib.parse import urlparse

import requests


@dataclass(frozen=True)
class Provider:
    id: str
    label: str
    base_url: str
    default_model: str
    key_url: str
    key_hint: str
    free_tier: bool
    # OpenAI and Groq want max_completion_tokens; most others only know max_tokens.
    token_param: str = "max_tokens"


PROVIDERS: dict[str, Provider] = {p.id: p for p in [
    Provider("groq", "Groq", "https://api.groq.com/openai/v1", "openai/gpt-oss-20b",
             "https://console.groq.com/keys", "gsk_…", True, "max_completion_tokens"),
    Provider("gemini", "Google Gemini", "https://generativelanguage.googleapis.com/v1beta/openai/", "gemini-2.5-flash",
             "https://aistudio.google.com/apikey", "AIza…", True),
    Provider("openrouter", "OpenRouter", "https://openrouter.ai/api/v1", "google/gemma-4-31b-it:free",
             "https://openrouter.ai/keys", "sk-or-…", True),
    Provider("cerebras", "Cerebras", "https://api.cerebras.ai/v1", "gpt-oss-120b",
             "https://cloud.cerebras.ai", "csk-…", False),
    Provider("mistral", "Mistral", "https://api.mistral.ai/v1", "mistral-small-latest",
             "https://console.mistral.ai/api-keys", "", True),
    Provider("openai", "OpenAI", "https://api.openai.com/v1", "gpt-4o-mini",
             "https://platform.openai.com/api-keys", "sk-…", False, "max_completion_tokens"),
]}

CUSTOM_ID = "custom"


@dataclass(frozen=True)
class LLMConfig:
    label: str
    base_url: str
    api_key: str
    model: str
    token_param: str = "max_tokens"


# --- Picking a model automatically -------------------------------------------------
# Model names change faster than this file does, so the default is chosen from the
# provider's own model list (using the person's key). The static default_model above is
# only the fallback when the list can't be fetched.

_NOT_CHAT = re.compile(r"whisper|orpheus|guard|tts|embed|moderation|imagen|veo|audio|transcribe|realtime|dall|image|live|aqa|allam|-vl\b|vision|omni", re.I)
_MODEL_TTL = 3600
_model_cache: dict[tuple[str, str], tuple[float, str]] = {}
_model_lock = threading.Lock()


def _list_models(base_url: str, api_key: str) -> list[dict]:
    response = requests.get(base_url.rstrip("/") + "/models", headers={"Authorization": f"Bearer {api_key}"}, timeout=8)
    response.raise_for_status()
    data = response.json()
    items = data.get("data") or data.get("models") or []
    models = []
    for item in items:
        model_id = item.get("id") or item.get("name") or ""
        models.append({**item, "id": model_id.removeprefix("models/")})
    return models


def pick_model(provider_id: str, models: list[dict], fallback: str) -> str:
    """Choose the best default chat model from a provider's list."""
    chat = [m for m in models if m["id"] and not _NOT_CHAT.search(m["id"])]
    ids = [m["id"] for m in chat]

    def first(*preferred: str) -> str | None:
        return next((p for p in preferred if p in ids), None)

    if provider_id == "groq":
        return first("openai/gpt-oss-20b", "openai/gpt-oss-120b") or (ids[0] if ids else fallback)
    if provider_id == "cerebras":
        return first("gpt-oss-120b") or (ids[0] if ids else fallback)
    if provider_id == "mistral":
        return first("mistral-small-latest") or next((i for i in ids if i.endswith("small-latest")), fallback)
    if provider_id == "openai":
        return first("gpt-4o-mini") or next((i for i in ids if re.fullmatch(r"gpt-[\d.]+(o)?-mini", i)), fallback)
    if provider_id == "gemini":
        versions = [(float(m.group(1)), i) for i in ids if (m := re.fullmatch(r"gemini-(\d+(?:\.\d+)?)-flash", i))]
        return max(versions)[1] if versions else fallback
    if provider_id == "openrouter":
        free = [m for m in chat if m["id"].endswith(":free") and "response_format" in (m.get("supported_parameters") or [])]
        free = [m for m in free if not re.search(r"\b1\.7b\b|toolcall|flint|~", m["id"])]
        for family in ("gpt-oss", "gemma", "glm", "llama", "qwen", "nemotron"):
            match = next((m["id"] for m in free if family in m["id"]), None)
            if match:
                return match
        return free[0]["id"] if free else fallback
    return fallback


def resolve_model(provider: Provider, api_key: str) -> str:
    """The provider's best default model for this key, cached for an hour. Never raises."""
    cache_key = (provider.id, hashlib.sha256(api_key.encode()).hexdigest()[:16])
    now = time.time()
    with _model_lock:
        hit = _model_cache.get(cache_key)
        if hit and now - hit[0] < _MODEL_TTL:
            return hit[1]
    try:
        model = pick_model(provider.id, _list_models(provider.base_url, api_key), provider.default_model)
    except Exception:
        # Bad key, offline, odd response shape: use the static default and let the real call report the problem.
        return provider.default_model
    with _model_lock:
        _model_cache[cache_key] = (now, model)
    return model


class ProviderError(ValueError):
    """The provider settings sent with a request are unusable."""


def public_catalog() -> list[dict]:
    """What the front-end needs to render the picker. No secrets."""
    return [
        {
            "id": p.id, "label": p.label, "defaultModel": p.default_model,
            "keyUrl": p.key_url, "keyHint": p.key_hint, "freeTier": p.free_tier,
        }
        for p in PROVIDERS.values()
    ]


def check_public_https_url(url: str) -> None:
    """Reject anything that isn't a public https host, so a custom URL can't reach our network."""
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ProviderError("The custom base URL must start with https://")
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(parsed.hostname, parsed.port or 443, type=socket.SOCK_STREAM)}
    except socket.gaierror:
        raise ProviderError("Couldn't resolve the custom base URL's host.")
    for address in addresses:
        ip = ipaddress.ip_address(address.split("%")[0])
        if not ip.is_global:
            raise ProviderError("The custom base URL must point to a public host.")


def build_config(provider_id: str, api_key: str, model: str | None, base_url: str | None) -> LLMConfig:
    """Turn what the browser sent into a validated config. Blocking: custom URLs do a DNS lookup."""
    if provider_id == CUSTOM_ID:
        base_url = (base_url or "").strip()
        model = (model or "").strip()
        if not base_url or not model:
            raise ProviderError("A custom provider needs both a base URL and a model name.")
        check_public_https_url(base_url)
        return LLMConfig("your provider", base_url, api_key, model)
    provider = PROVIDERS.get(provider_id)
    if provider is None:
        raise ProviderError("Unknown provider.")
    chosen = (model or "").strip() or resolve_model(provider, api_key)
    return LLMConfig(provider.label, provider.base_url, api_key, chosen, provider.token_param)
