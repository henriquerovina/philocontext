from abc import ABC, abstractmethod
from groq import AuthenticationError, Groq
from access import LLMKeyError, user_api_key
from config import GROQ_API_KEY, MODEL


class BaseAgent(ABC):
    def __init__(self, temperature: float = 0.3):
        self._shared_client = Groq(api_key=GROQ_API_KEY)
        self.model = MODEL
        self.temperature = temperature

    @property
    def client(self) -> Groq:
        """The requester's own client when they brought a key, else the shared one."""
        key = user_api_key.get()
        return Groq(api_key=key) if key else self._shared_client

    def call_llm(self, system_prompt: str, user_prompt: str, json_mode: bool = False, reasoning_effort: str | None = None, max_completion_tokens: int | None = None) -> str:
        try:
            kwargs = {}
            if json_mode:
                kwargs["response_format"] = {"type": "json_object"}
            if reasoning_effort is not None:
                kwargs["reasoning_effort"] = reasoning_effort
            if max_completion_tokens is not None:
                kwargs["max_completion_tokens"] = max_completion_tokens
            completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model=self.model,
                temperature=self.temperature,
                **kwargs
            )
            return completion.choices[0].message.content
        except AuthenticationError as e:
            if user_api_key.get():
                raise LLMKeyError("Groq rejected your API key. Check it in the key settings (top right).") from e
            return f"Agent Error: {str(e)}"
        except Exception as e:
            return f"Agent Error: {str(e)}"

    @abstractmethod
    def process(self, *args, **kwargs):
        pass
