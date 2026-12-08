"""Un turno de conversación por voz: interpreta lo que dijo el estudiante.

Privacidad: la transcripción solo existe en memoria durante esta función. No se guarda en la
base de datos ni se escribe en logs. El turno no guarda la respuesta: si se confirma, el teléfono
la guarda con el endpoint normal (solo option_id).
"""

import asyncio
import logging
import re
import uuid
from collections import OrderedDict
from dataclasses import dataclass
from typing import Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import AppError
from app.models import Event, Participant, Question
from app.services.ai.mock import MockAIProvider, confirm_reply
from app.services.ai.safety import SAFE_REPLIES, check_safety
from app.services.ai.text import sanitize_transcript
from app.services.ai.types import (
    AIProvider,
    AIProviderError,
    Interpretation,
    OptionContext,
    QuestionContext,
    SafetyFlag,
)
from app.services.attempts.service import get_open_attempt

log = logging.getLogger(__name__)

CONFIDENCE_THRESHOLD = 0.7
REPROMPT = "Mmm, no te entendí bien. ¿Me lo repites?"
FALLBACK = "No te entendí esta vez. Elige una opción aquí abajo."
TOO_MANY = "¡Conversamos un montón! Para esta ronda, elige una opción aquí abajo."

Action = Literal["confirm", "reprompt", "fallback"]
# Emojis y pictogramas: SoftBot nunca los usa (regla del proyecto).
_EMOJI = re.compile("[\U0001f000-\U0001faff☀-➿️]")


@dataclass(frozen=True)
class TurnResult:
    action: Action
    option_id: uuid.UUID | None
    option_label: str | None
    softbot_reply: str
    safety_flag: SafetyFlag


class TurnCounter:
    """Turnos por intento, en memoria (un proceso). Limita el costo de la IA por conversación."""

    def __init__(self, max_entries: int = 10_000) -> None:
        self._counts: OrderedDict[uuid.UUID, int] = OrderedDict()
        self._max = max_entries

    def hit(self, attempt_id: uuid.UUID) -> int:
        count = self._counts.pop(attempt_id, 0) + 1
        self._counts[attempt_id] = count
        while len(self._counts) > self._max:
            self._counts.popitem(last=False)
        return count


turn_counter = TurnCounter()


def _clean_reply(text: str) -> str:
    return _EMOJI.sub("", text).strip()[:200]


def _safety_result(flag: SafetyFlag, retry: bool) -> TurnResult:
    # Datos personales: se le da una segunda oportunidad. Riesgo o contenido inapropiado: tarjetas.
    action: Action = "reprompt" if flag == "personal_data" and not retry else "fallback"
    return TurnResult(action, None, None, SAFE_REPLIES[flag], flag)


async def _load_question(session: AsyncSession, event: Event, question_id: uuid.UUID) -> Question:
    question = await session.scalar(
        select(Question)
        .options(selectinload(Question.options))
        .where(Question.id == question_id, Question.activity_id == event.activity_id)
    )
    if question is None:
        raise AppError(404, "QUESTION_NOT_FOUND", "No encontramos esa pregunta.")
    return question


async def _interpret(provider: AIProvider, context: QuestionContext, text: str) -> Interpretation:
    timeout = get_settings().ai_timeout_seconds
    try:
        return await asyncio.wait_for(provider.interpret(context, text), timeout=timeout + 1)
    except (AIProviderError, TimeoutError) as exc:
        # Sin el texto en el log: solo el tipo de fallo.
        log.warning("IA no disponible (%s): se usa el modo mock", type(exc).__name__)
        return await MockAIProvider().interpret(context, text)


async def _decide(provider: AIProvider, question: Question, text: str, retry: bool) -> TurnResult:
    """La IA elige una opción de la pregunta; con poca confianza se repregunta."""
    context = QuestionContext(
        prompt=question.softbot_prompt,
        options=tuple(OptionContext(o.id, o.label, tuple(o.keywords)) for o in question.options),
    )
    result = await _interpret(provider, context, text)
    if result.safety_flag != "none":
        return _safety_result(result.safety_flag, retry)

    labels = {o.id: o.label for o in question.options}
    if result.option_id in labels and result.confidence >= CONFIDENCE_THRESHOLD:
        label = labels[result.option_id]
        reply = _clean_reply(result.softbot_reply) or confirm_reply(label)
        return TurnResult("confirm", result.option_id, label, reply, "none")

    if retry:
        return TurnResult("fallback", None, None, FALLBACK, "none")
    return TurnResult("reprompt", None, None, REPROMPT, "none")


async def interpret_turn(
    session: AsyncSession,
    participant: Participant,
    event: Event,
    attempt_id: uuid.UUID,
    question_id: uuid.UUID,
    transcript: str,
    retry: bool,
    provider: AIProvider,
) -> TurnResult:
    if not event.voice_ai_enabled:
        raise AppError(409, "VOICE_AI_DISABLED", "En este evento se responde tocando las opciones.")
    attempt = await get_open_attempt(session, participant, attempt_id)
    question = await _load_question(session, event, question_id)

    if turn_counter.hit(attempt.id) > get_settings().ai_max_turns_per_attempt:
        return TurnResult("fallback", None, None, TOO_MANY, "none")

    text = sanitize_transcript(transcript)
    flag = check_safety(text)
    if flag != "none":
        return _safety_result(flag, retry)
    if not text:
        return TurnResult(
            "fallback" if retry else "reprompt", None, None, FALLBACK if retry else REPROMPT, "none"
        )

    return await _decide(provider, question, text, retry)
