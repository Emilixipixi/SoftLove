"""Preguntas del Dúo en pantalla: abiertas, inventadas por la IA en una sola llamada por partida.

Público: estudiantes universitarios (mayores de edad). Límites que no se saltan:
- Solo categorías de gustos permitidas.
- El servidor revisa cada pregunta. Si toca un tema prohibido (cuerpo, sexo, religión, política,
  familia, salud, dinero, datos personales; y romance en el modo Amistad) o la IA falla, se usa
  una pregunta del banco aprobado.
"""

import logging
import random

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Event, Question
from app.services.ai.budget import budget
from app.services.ai.structured import StructuredCallError
from app.services.screen_duo.ai_questions import SYSTEM_PROMPT, AIQuestionGenerator, system_prompt
from app.services.screen_duo.modes import QUESTION_BANK, DuoMode
from app.services.screen_duo.question import DuoQuestion, QuestionGenerator, Source
from app.services.screen_duo.validation import (
    is_closed_or_why,
    is_safe_text,
    validate_generated,
    validate_set,
)
from app.services.screen_duo.zodiac import ZODIAC_CATEGORY, ZODIAC_PROMPT

__all__ = [
    "SYSTEM_PROMPT",
    "AIQuestionGenerator",
    "BankQuestionGenerator",
    "DuoQuestion",
    "QuestionGenerator",
    "Source",
    "is_closed_or_why",
    "is_safe_text",
    "load_bank",
    "mode_bank",
    "prepare_set",
    "standalone_prompt",
    "system_prompt",
    "validate_generated",
    "validate_set",
]

log = logging.getLogger(__name__)


class BankQuestionGenerator:
    """Preguntas aprobadas del evento (sin IA o cuando la IA falla o se descarta)."""

    def __init__(self, bank: list[DuoQuestion]) -> None:
        self._bank = bank

    async def generate(self, previous: list[DuoQuestion]) -> DuoQuestion:
        used = {q.prompt for q in previous}
        pool = [q for q in self._bank if q.prompt not in used] or self._bank
        return random.choice(pool)  # noqa: S311 (orden de preguntas, no criptográfico)


def standalone_prompt(prompt: str) -> str:
    """Quita la entrada que solo tiene sentido en orden ("Última:", "Empecemos con música:").

    El Dúo en pantalla toma preguntas del banco al azar, así que "Última: si mañana viajaras..."
    podía salir como primera pregunta. Se quita el prefijo corto antes de los dos puntos y se
    pone mayúscula a lo que queda.
    """
    head, sep, rest = prompt.partition(":")
    if not sep or "¿" in head or len(head.split()) > 4 or not rest.strip():
        return prompt
    rest = rest.strip()
    i = 1 if rest.startswith("¿") and len(rest) > 1 else 0
    return rest[:i] + rest[i].upper() + rest[i + 1 :]


async def load_bank(session: AsyncSession, event: Event) -> list[DuoQuestion]:
    questions = await session.scalars(
        select(Question).where(Question.activity_id == event.activity_id)
    )
    return [
        DuoQuestion(prompt=standalone_prompt(q.softbot_prompt), category=q.category, source="banco")
        for q in questions
    ]


def mode_bank(mode: DuoMode) -> list[DuoQuestion]:
    """Preguntas aprobadas del modo, abiertas y de pocas palabras (cuando la IA no está o falla)."""
    return [
        DuoQuestion(prompt=prompt, category=category, source="banco")
        for category, prompt in QUESTION_BANK.get(mode, [])
    ]


async def prepare_set(
    generator: QuestionGenerator | None,
    bank: BankQuestionGenerator,
    count: int,
    mode: DuoMode = "amistad",
) -> list[DuoQuestion]:
    """Las 5 preguntas: primero la del signo zodiacal (fija en todos los modos) y las demás de
    la IA en una sola llamada; si falta alguna, del banco."""
    questions: list[DuoQuestion] = [
        DuoQuestion(prompt=ZODIAC_PROMPT, category=ZODIAC_CATEGORY, source="banco")
    ]
    count = max(0, count - 1)
    if count == 0:
        return questions
    if generator is not None and budget.try_spend():
        try:
            questions += (await generator.generate_set(count, mode))[:count]
        except StructuredCallError as exc:
            # Detalle del proveedor (clave, modelo, saldo), nunca contenido de estudiantes.
            log.warning("Preguntas de la IA no usadas: %s. Se usa el banco.", exc)
        else:
            if len(questions) - 1 < count:
                log.warning(
                    "La IA dio %s preguntas válidas de %s; se completan con el banco",
                    len(questions) - 1,
                    count,
                )
    while len(questions) < count + 1:
        questions.append(await bank.generate(questions))
    return questions
