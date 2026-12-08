"""Proveedor real: Claude (Anthropic Messages API) con salida estructurada vía herramienta.

- La clave vive solo en el backend (AI_API_KEY).
- El modelo responde llamando a la herramienta "registrar_respuesta"; su entrada se valida con
  Pydantic y el option_id debe ser una de las opciones de la pregunta.
- Nunca se incluye la transcripción en errores ni en logs.
"""

import json
from typing import Any

import httpx
from pydantic import ValidationError

from app.services.ai.types import AIProviderError, Interpretation, QuestionContext

API_URL = "https://api.anthropic.com/v1/messages"
API_VERSION = "2023-06-01"
TOOL_NAME = "registrar_respuesta"

SYSTEM_PROMPT = """Eres SoftBot, el personaje amigable de SoftLove, una actividad de amistad para \
estudiantes universitarios en Ecuador.

Tu única tarea: interpretar lo que el estudiante dijo y elegir cuál de las opciones de la \
pregunta corresponde mejor, llamando a la herramienta registrar_respuesta.

Reglas obligatorias:
- Solo hablas de la actividad. No respondes otras preguntas ni conversas de otros temas.
- No pides ni usas datos personales. Si el estudiante dice su nombre, teléfono, curso, dirección o \
algo personal, no lo repites: safety_flag = "personal_data".
- Nunca haces comentarios románticos, de pareja, de apariencia física, ni sobre religión, \
política, salud o familia. Todo es amistad y grupo.
- Si hay contenido inapropiado: safety_flag = "inappropriate". Si hay señales de riesgo o malestar \
(tristeza profunda, daño, acoso): safety_flag = "risk".
- softbot_reply: una frase corta (máximo 120 caracteres), natural, divertida y apropiada para \
jóvenes universitarios, en español neutro. Sin emojis.
- Si ninguna opción encaja o no estás seguro, option_id = null y confidence baja.
- confidence entre 0 y 1: qué tan seguro estás de la opción elegida."""


def _tool_schema(question: QuestionContext) -> dict[str, Any]:
    return {
        "name": TOOL_NAME,
        "description": "Registra la opción que mejor corresponde a lo que dijo el estudiante.",
        "input_schema": {
            "type": "object",
            "properties": {
                "option_id": {
                    "type": ["string", "null"],
                    "enum": [str(o.id) for o in question.options] + [None],
                },
                "confidence": {"type": "number", "minimum": 0, "maximum": 1},
                "softbot_reply": {"type": "string", "maxLength": 200},
                "safety_flag": {
                    "type": "string",
                    "enum": ["none", "personal_data", "inappropriate", "risk"],
                },
            },
            "required": ["option_id", "confidence", "softbot_reply", "safety_flag"],
        },
    }


def _user_message(question: QuestionContext, transcript: str) -> str:
    options = "\n".join(f"- {o.id}: {o.label}" for o in question.options)
    return (
        f"Pregunta de SoftBot: {question.prompt}\n\nOpciones:\n{options}\n\n"
        "Lo que dijo el estudiante (texto transcrito): "
        f"{json.dumps(transcript, ensure_ascii=False)}"
    )


def _interpretation_from(data: Any, question: QuestionContext) -> Interpretation:
    """Valida la salida de la herramienta: la IA nunca elige algo fuera de la pregunta."""
    tool_input = next(
        (
            block.get("input")
            for block in data.get("content", [])
            if block.get("type") == "tool_use" and block.get("name") == TOOL_NAME
        ),
        None,
    )
    if not isinstance(tool_input, dict):
        raise AIProviderError("La IA no devolvió la salida estructurada")
    try:
        interpretation = Interpretation.model_validate(tool_input)
    except ValidationError:
        raise AIProviderError("Salida estructurada no válida") from None
    valid_ids = {o.id for o in question.options}
    if interpretation.option_id is not None and interpretation.option_id not in valid_ids:
        return interpretation.model_copy(update={"option_id": None, "confidence": 0.0})
    return interpretation


class AnthropicProvider:
    name = "anthropic"

    def __init__(
        self,
        api_key: str,
        model: str,
        timeout: float,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._timeout = timeout
        self._transport = transport

    async def interpret(self, question: QuestionContext, transcript: str) -> Interpretation:
        body = {
            "model": self._model,
            "max_tokens": 150,
            "system": SYSTEM_PROMPT,
            "tools": [_tool_schema(question)],
            "tool_choice": {"type": "tool", "name": TOOL_NAME},
            "messages": [{"role": "user", "content": _user_message(question, transcript)}],
        }
        headers = {
            "x-api-key": self._api_key,
            "anthropic-version": API_VERSION,
            "content-type": "application/json",
        }
        try:
            async with httpx.AsyncClient(
                timeout=self._timeout, transport=self._transport
            ) as client:
                response = await client.post(API_URL, json=body, headers=headers)
                response.raise_for_status()
                data = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise AIProviderError(f"Fallo al llamar a la IA: {type(exc).__name__}") from None

        return _interpretation_from(data, question)
