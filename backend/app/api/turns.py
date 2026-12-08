"""Turnos de conversación por voz (Fase 5).

- POST .../turns: el navegador ya transcribió (Web Speech API) y envía el texto.
- POST .../turns/audio: el navegador envía el audio y el servidor lo transcribe
  (VITE_STT_MODE=server).
En ambos casos el texto y el audio se procesan en memoria y se descartan.
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Request, UploadFile

from app.api.deps import ParticipantDep, SessionDep
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.ratelimit import limiter, participant_key
from app.schemas.public import ErrorResponse, TurnOut, TurnRequest
from app.services.ai.provider import get_ai_provider
from app.services.ai.turns import TurnResult, interpret_turn
from app.services.ai.types import AIProvider
from app.services.stt.provider import STTError, STTProvider, get_stt_provider

router = APIRouter(prefix="/api/v1/participant", tags=["voice"])

_ERRORS: dict[int | str, dict[str, object]] = {
    401: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    413: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    429: {"model": ErrorResponse},
}

AIProviderDep = Annotated[AIProvider, Depends(get_ai_provider)]
STTProviderDep = Annotated[STTProvider, Depends(get_stt_provider)]


def _out(result: TurnResult) -> TurnOut:
    return TurnOut(
        action=result.action,
        option_id=result.option_id,
        option_label=result.option_label,
        softbot_reply=result.softbot_reply,
        safety_flag=result.safety_flag,
    )


@router.post("/attempts/{attempt_id}/turns", response_model=TurnOut, responses=_ERRORS)
@limiter.limit("30/minute", key_func=participant_key)
async def voice_turn(
    request: Request,
    attempt_id: uuid.UUID,
    body: TurnRequest,
    ctx: ParticipantDep,
    session: SessionDep,
    provider: AIProviderDep,
) -> TurnOut:
    result = await interpret_turn(
        session,
        ctx.participant,
        ctx.event,
        attempt_id,
        body.question_id,
        body.transcript,
        body.retry,
        provider,
    )
    return _out(result)


@router.post("/attempts/{attempt_id}/turns/audio", response_model=TurnOut, responses=_ERRORS)
@limiter.limit("30/minute", key_func=participant_key)
async def voice_turn_audio(
    request: Request,
    attempt_id: uuid.UUID,
    question_id: Annotated[uuid.UUID, Form()],
    audio: Annotated[UploadFile, File()],
    ctx: ParticipantDep,
    session: SessionDep,
    provider: AIProviderDep,
    stt: STTProviderDep,
    retry: Annotated[bool, Form()] = False,
) -> TurnOut:
    if not ctx.event.voice_ai_enabled:
        raise AppError(409, "VOICE_AI_DISABLED", "En este evento se responde tocando las opciones.")
    limit = get_settings().stt_max_bytes
    data = await audio.read(limit + 1)
    await audio.close()
    if len(data) > limit:
        raise AppError(
            413, "AUDIO_TOO_LARGE", "El audio es demasiado largo. Intenta con una respuesta corta."
        )
    try:
        transcript = await stt.transcribe(data, audio.content_type or "audio/webm")
    except STTError:
        transcript = ""
    finally:
        del data  # el audio no sale de esta función
    result = await interpret_turn(
        session, ctx.participant, ctx.event, attempt_id, question_id, transcript, retry, provider
    )
    return _out(result)
