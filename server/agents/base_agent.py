import json
from abc import ABC, abstractmethod
from openai import AuthenticationError, BadRequestError, NotFoundError, OpenAI, PermissionDeniedError, RateLimitError
from access import LLMKeyError, user_llm
from config import GROQ_API_KEY, MODEL
from providers import PROVIDERS, LLMConfig

_GROQ = PROVIDERS["groq"]


def _extract_json(text: str) -> str:
    """Models without a strict JSON mode wrap the object in prose or code fences; cut it out."""
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        return text
    candidate = text[start:end + 1]
    try:
        json.loads(candidate)
        return candidate
    except ValueError:
        return text


def _detail(e: Exception) -> str:
    """Lower-cased error text including the provider's response body, which str(e) can omit."""
    return f"{e} {getattr(e, 'body', '')}".lower()


_BILLING_HINTS = ("credit balance", "insufficient_quota", "insufficient quota", "billing", "payment required", "out of credits", "exceeded your current quota")


_ADD_KEY = "Add your own API key (top right) to keep going. Several providers have free plans."


def _plan_problem(cfg: LLMConfig, e: Exception, own_key: bool) -> LLMKeyError | None:
    """Explain billing and rate-limit failures plainly, for the person's own key or the shared one."""
    detail = _detail(e)
    if any(hint in detail for hint in _BILLING_HINTS):
        if own_key:
            return LLMKeyError(
                f"{cfg.label} says your account has no credits or quota left. Check your plan and billing with {cfg.label}, "
                "or switch to a provider with a free plan.",
                status_code=402,
            )
        return LLMKeyError(f"The free service is out of capacity right now. {_ADD_KEY}", status_code=503)
    if isinstance(e, RateLimitError):
        if own_key:
            return LLMKeyError(f"{cfg.label} is rate-limiting your key right now. Wait a minute and try again.", status_code=429)
        return LLMKeyError(f"The free service is busy right now. Try again in a minute, or add your own API key (top right).", status_code=429)
    return None


class BaseAgent(ABC):
    def __init__(self, temperature: float = 0.3):
        self._shared = LLMConfig(_GROQ.label, _GROQ.base_url, GROQ_API_KEY or "", MODEL, _GROQ.token_param)
        self.temperature = temperature

    @property
    def config(self) -> LLMConfig:
        """The requester's own provider settings when they brought a key, else the shared setup."""
        return user_llm.get() or self._shared

    def call_llm(self, system_prompt: str, user_prompt: str, json_mode: bool = False, reasoning_effort: str | None = None, max_completion_tokens: int | None = None) -> str:
        cfg = self.config
        try:
            client = OpenAI(api_key=cfg.api_key or "missing", base_url=cfg.base_url, timeout=90)
            params = {
                "model": cfg.model,
                "temperature": self.temperature,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }
            # Only the gpt-oss family takes reasoning_effort; others would reject it.
            if reasoning_effort is not None and "gpt-oss" in cfg.model.lower():
                params["reasoning_effort"] = reasoning_effort
            if max_completion_tokens is not None:
                params[cfg.token_param] = max_completion_tokens
            if json_mode:
                try:
                    completion = client.chat.completions.create(response_format={"type": "json_object"}, **params)
                except BadRequestError as e:
                    # Not every provider/model has JSON mode; the prompts already ask for JSON.
                    if "response_format" not in _detail(e) and "json" not in _detail(e):
                        raise
                    completion = client.chat.completions.create(**params)
            else:
                completion = client.chat.completions.create(**params)
            text = completion.choices[0].message.content or ""
            return _extract_json(text) if json_mode else text
        except (AuthenticationError, PermissionDeniedError) as e:
            if problem := _plan_problem(cfg, e, bool(user_llm.get())):
                raise problem from e
            if user_llm.get():
                raise LLMKeyError(f"{cfg.label} rejected your API key. Check it in the key settings (top right).") from e
            # The shared key itself is bad: that's ours to fix, so don't dress it up as empty results.
            print(f"[shared key rejected] {e}")
            raise LLMKeyError(f"The free service is unavailable right now. {_ADD_KEY}", status_code=503) from e
        except BadRequestError as e:
            # Gemini reports a bad key as a 400 rather than a 401.
            if user_llm.get() and "api key" in _detail(e):
                raise LLMKeyError(f"{cfg.label} rejected your API key. Check it in the key settings (top right).") from e
            if problem := _plan_problem(cfg, e, bool(user_llm.get())):
                raise problem from e
            return f"Agent Error: {e} {getattr(e, 'body', '')}"
        except NotFoundError as e:
            if user_llm.get():
                raise LLMKeyError(f"{cfg.label} doesn't recognise the model \"{cfg.model}\". Check the model name in the key settings.") from e
            return f"Agent Error: {str(e)}"
        except Exception as e:
            if problem := _plan_problem(cfg, e, bool(user_llm.get())):
                raise problem from e
            return f"Agent Error: {str(e)}"

    @abstractmethod
    def process(self, *args, **kwargs):
        pass
