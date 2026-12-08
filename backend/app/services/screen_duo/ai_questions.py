"""Preguntas inventadas por la IA en una sola llamada por partida."""

import random
from typing import Any

from app.models.enums import QuestionCategory
from app.services.ai.structured import Vendor, call_structured
from app.services.screen_duo.modes import QUESTION_FOCUS, DuoMode
from app.services.screen_duo.question import DuoQuestion
from app.services.screen_duo.validation import validate_set

TOOL_NAME = "crear_preguntas"
_TOOL_DESCRIPTION = "Registra las preguntas abiertas para el Dúo en pantalla."

SYSTEM_PROMPT = """Eres SoftBot, de SoftLove: un juego para dos estudiantes universitarios \
(mayores de edad) en Ecuador que juegan juntos. Esta partida es {focus}

Crea preguntas ABIERTAS, simples y llamativas, que se respondan con pocas palabras (de una a \
cuatro). Que inviten a imaginar o a elegir algo propio. Ejemplos del estilo: "Si fueras una mezcla \
de dos animales, ¿cuáles serían?", "¿Qué superpoder elegirías por un día?", "Si tu vida fuera una \
película, ¿qué género sería?". Llama a la herramienta crear_preguntas.

Reglas obligatorias:
- Nunca des opciones para elegir (nada de "¿esto o aquello?"): la respuesta la inventa cada uno.
- Nunca pidas explicar: nada de "por qué" ni "cómo". Máximo 80 caracteres.
- No preguntes por el signo zodiacal: esa pregunta ya va fija al inicio.
- Temas distintos entre sí.
- Prohibido en todos los modos: contenido sexual, apariencia o cuerpo, religión, política, \
familia, salud, dinero, drogas o alcohol y datos personales (nombre, edad, universidad, dónde \
vive, redes).
- Segunda persona, sin nombres, español neutro, sin emojis.
- Preguntas variadas y originales: cada partida debe sentirse distinta."""


def system_prompt(mode: DuoMode) -> str:
    return SYSTEM_PROMPT.format(focus=QUESTION_FOCUS[mode])


def _parameters(count: int) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": {
            "questions": {
                "type": "array",
                "minItems": count,
                "maxItems": count,
                "items": {
                    "type": "object",
                    "properties": {
                        "category": {"type": "string", "enum": [c.value for c in QuestionCategory]},
                        "prompt": {"type": "string", "maxLength": 80},
                    },
                    "required": ["category", "prompt"],
                },
            }
        },
        "required": ["questions"],
    }


class AIQuestionGenerator:
    """Pide las preguntas a Claude o ChatGPT."""

    def __init__(
        self, vendor: Vendor, api_key: str, model: str, timeout: float, transport: Any = None
    ) -> None:
        self._vendor = vendor
        self._api_key = api_key
        self._model = model
        self._timeout = timeout
        self._transport = transport

    async def generate_set(self, count: int, mode: DuoMode = "amistad") -> list[DuoQuestion]:
        # Una semilla al azar hace que cada partida tenga preguntas distintas.
        seed = random.choice(  # noqa: S311 (variedad, no criptográfico)
            [
                "de imaginar",
                "de 'si fueras...'",
                "de favoritos inesperados",
                "creativas y divertidas",
                "sorprendentes",
            ]
        )
        args = await call_structured(
            vendor=self._vendor,
            api_key=self._api_key,
            model=self._model,
            timeout=self._timeout,
            system=system_prompt(mode),
            user=f"Crea {count} preguntas distintas, {seed}.",
            name=TOOL_NAME,
            description=_TOOL_DESCRIPTION,
            parameters=_parameters(count),
            max_tokens=600,
            transport=self._transport,
        )
        return validate_set(args, mode)
