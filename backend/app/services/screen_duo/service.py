"""Dúo en pantalla: dos estudiantes en la misma PC, 5 preguntas abiertas habladas y su afinidad.

Modos: Amistad (siempre) y Crush o Pareja (solo si el evento los activa; universitarios).

Privacidad:
- Los apodos nunca llegan al servidor: viven en el navegador de esa PC.
- La partida vive solo en memoria (30 minutos) y no se guarda en la base de datos.
- Lo que dice el primero se guarda en memoria solo hasta que responde el segundo; después de
  compararlas, las dos respuestas se descartan. Nunca van a logs.
"""

from dataclasses import dataclass
from typing import Literal

from app.core.errors import AppError
from app.models import Event
from app.models.enums import EventStatus
from app.services.ai.safety import SAFE_REPLIES, check_safety
from app.services.ai.text import sanitize_transcript
from app.services.ai.types import SafetyFlag
from app.services.screen_duo.generator import (
    DuoQuestion,
    QuestionGenerator,
    prepare_set,
)
from app.services.screen_duo.judge import PairJudge, judge_pair
from app.services.screen_duo.modes import DuoMode, is_romantic
from app.services.screen_duo.result import (
    ANSWER_FLOOR,
    ScreenDuoResult,
    compute_result,
    displayed_affinity,
)
from app.services.screen_duo.store import TOTAL_QUESTIONS, ScreenDuo, store

__all__ = [
    "TOTAL_QUESTIONS",
    "ScreenDuoResult",
    "compute_result",
    "displayed_affinity",
    "store",
]

MAX_TURNS = 60

Player = Literal["A", "B"]
Action = Literal["confirm", "reprompt", "fallback"]

FIRST_REPLIES = (
    "¡Anotado!",
    "¡Buena respuesta!",
    "¡Me gusta!",
    "¡Interesante!",
    "¡Listo!",
)


@dataclass(frozen=True)
class AnswerResult:
    action: Action
    softbot_reply: str
    safety_flag: SafetyFlag
    both_answered: bool
    similarity: int | None


def check_event(event: Event, mode: DuoMode = "amistad") -> None:
    if event.status != EventStatus.ACTIVE:
        raise AppError(409, "EVENT_NOT_ACTIVE", "El evento no está activo en este momento.")
    if not event.duo_enabled:
        raise AppError(409, "DUO_DISABLED", "El Modo Dúo no está activado en este evento.")
    if is_romantic(mode) and not event.romantic_modes_enabled:
        raise AppError(
            409, "MODE_DISABLED", "Los modos Crush y Pareja no están activados en este evento."
        )


def available_modes(event: Event) -> list[DuoMode]:
    if event.romantic_modes_enabled:
        return ["amistad", "crush", "pareja"]
    return ["amistad"]


async def question_for(
    duo: ScreenDuo, index: int, generator: QuestionGenerator | None
) -> DuoQuestion:
    """Devuelve la pregunta `index` (1 a 5); las 5 se preparan juntas al empezar."""
    if not 1 <= index <= TOTAL_QUESTIONS:
        raise AppError(422, "QUESTION_OUT_OF_RANGE", "Son 5 preguntas.")
    async with duo.lock:
        if index <= len(duo.questions):
            return duo.questions[index - 1]
        if index != len(duo.questions) + 1:
            raise AppError(409, "QUESTION_ORDER", "Primero respondan la pregunta anterior.")
        previous = len(duo.questions)
        if previous and previous not in duo.scores:
            raise AppError(409, "QUESTION_ORDER", "Primero respondan la pregunta anterior.")
        if not duo.prepared:
            duo.prepared = await prepare_set(generator, duo.bank, TOTAL_QUESTIONS, duo.mode)
        question = duo.prepared[index - 1]
        duo.questions.append(question)
        return question


def _get_question(duo: ScreenDuo, index: int) -> DuoQuestion:
    if not 1 <= index <= len(duo.questions):
        raise AppError(404, "QUESTION_NOT_FOUND", "Esa pregunta todavía no existe.")
    return duo.questions[index - 1]


def _rejected(text: str, retry: bool, mode: DuoMode) -> AnswerResult | None:
    """Respuesta que no se compara: tema no permitido o no se escuchó nada."""
    flag = check_safety(text, romance_ok=is_romantic(mode))
    if flag != "none":
        # Datos personales: se repite la pregunta. Riesgo o inapropiado: se pide escribir otra cosa.
        action: Action = "reprompt" if flag == "personal_data" and not retry else "fallback"
        return AnswerResult(action, SAFE_REPLIES[flag], flag, False, None)
    if len(text) >= 2:
        return None
    if retry:
        return AnswerResult(
            "fallback", "No te escuché. Puedes escribir tu respuesta.", "none", False, None
        )
    return AnswerResult("reprompt", "No te escuché bien. ¿Me lo repites?", "none", False, None)


async def answer(
    duo: ScreenDuo,
    index: int,
    player: Player,
    transcript: str,
    retry: bool,
    judge: PairJudge | None,
) -> AnswerResult:
    """Respuesta libre (hablada o escrita) de un jugador."""
    question = _get_question(duo, index)
    duo.turns += 1
    if duo.turns > MAX_TURNS:
        raise AppError(
            429, "SCREEN_DUO_TOO_MANY_TURNS", "La partida tuvo demasiados intentos. Empiecen otra."
        )
    if player == "B" and index not in duo.pending_a:
        raise AppError(409, "QUESTION_ORDER", "Primero responde el jugador 1.")

    text = sanitize_transcript(transcript)
    rejected = _rejected(text, retry, duo.mode)
    if rejected is not None:
        return rejected
    if player == "A":
        duo.pending_a[index] = text
        return AnswerResult(
            "confirm", FIRST_REPLIES[index % len(FIRST_REPLIES)], "none", False, None
        )

    verdict = await judge_pair(judge, question.prompt, duo.pending_a.pop(index), text, duo.mode)
    # Piso por pregunta: responder y jugar juntos ya suma (pedido de Emilio, 3-dic-2026).
    duo.scores[index] = max(ANSWER_FLOOR, verdict.similarity)
    if verdict.common:
        duo.commons[index] = verdict.common
    duo.comments[index] = verdict.reply
    return AnswerResult("confirm", verdict.reply, "none", True, round(duo.scores[index] * 100))
