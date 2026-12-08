"""Proveedor real: ChatGPT (OpenAI Chat Completions) con salida estructurada vía función.

Mismas reglas que el proveedor de Claude: la clave vive solo en el backend, la respuesta se
valida con Pydantic, la opción debe ser de la pregunta y la transcripción nunca va a errores
ni a logs.
"""

import json
from typing import Any

import httpx
from pydantic import ValidationError

from app.services.ai.anthropic import SYSTEM_PROMPT, TOOL_NAME, _tool_schema, _user_message
from app.services.ai.types import AIProviderError, Interpretation, QuestionContext

API_URL = "https://api.openai.com/v1/chat/completions"
# El modelo más económico con llamadas a funciones; alcanza para elegir entre 3 a 5 opciones.
# Se cambia con AI_MODEL (por ejemplo gpt-4.1-mini si se equivoca mucho).
DEFAULT_MODEL = "gpt-4.1-nano"


def openai_model(configured: str) -> str:
    """AI_MODEL trae por defecto un modelo de Claude: con OpenAI se usa uno de OpenAI."""
    return DEFAULT_MODEL if not configured or configured.startswith("claude") else configured


async def call_function(
    *,
    api_key: str,
    model: str,
    timeout: float,  # noqa: ASYNC109 (tiempo de httpx, no de asyncio)
    system: str,
    user: str,
    name: str,
    description: str,
    parameters: dict[str, Any],
    max_tokens: int,
    transport: httpx.AsyncBaseTransport | None = None,
) -> Any:
    """Pide al modelo que llame a una función y devuelve sus argumentos ya decodificados."""
    body = {
        "model": model,
        "max_completion_tokens": max_tokens,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "tools": [
            {
                "type": "function",
                "function": {"name": name, "description": description, "parameters": parameters},
            }
        ],
        "tool_choice": {"type": "function", "function": {"name": name}},
    }
    async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
        response = await client.post(
            API_URL, json=body, headers={"Authorization": f"Bearer {api_key}"}
        )
        response.raise_for_status()
        data = response.json()
    calls = data["choices"][0]["message"].get("tool_calls") or []
    call = next((c for c in calls if c.get("function", {}).get("name") == name), None)
    if call is None:
        raise ValueError("El modelo no llamó a la función")
    return json.loads(call["function"]["arguments"])


class OpenAIProvider:
    name = "openai"

    def __init__(
        self,
        api_key: str,
        model: str,
        timeout: float,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._model = openai_model(model)
        self._timeout = timeout
        self._transport = transport

    async def interpret(self, question: QuestionContext, transcript: str) -> Interpretation:
        schema = _tool_schema(question)
        try:
            args = await call_function(
                api_key=self._api_key,
                model=self._model,
                timeout=self._timeout,
                system=SYSTEM_PROMPT,
                user=_user_message(question, transcript),
                name=TOOL_NAME,
                description=schema["description"],
                parameters=schema["input_schema"],
                max_tokens=150,
                transport=self._transport,
            )
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
            raise AIProviderError(f"Fallo al llamar a la IA: {type(exc).__name__}") from None
        try:
            interpretation = Interpretation.model_validate(args)
        except ValidationError:
            raise AIProviderError("Salida estructurada no válida") from None
        valid_ids = {o.id for o in question.options}
        if interpretation.option_id is not None and interpretation.option_id not in valid_ids:
            return interpretation.model_copy(update={"option_id": None, "confidence": 0.0})
        return interpretation
