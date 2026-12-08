"""Voz de SoftBot como audio (funciona en cualquier iPhone).

El teléfono pide el texto que dice SoftBot y recibe un audio normal. Solo textos de SoftBot:
nunca lo que dice el estudiante. El audio se guarda solo en memoria, para no generarlo dos veces.
"""

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel

from app.core.errors import AppError
from app.core.ratelimit import limiter
from app.schemas.public import ErrorResponse
from app.services.tts.provider import TTSError, TTSProvider, clean_speech_text, get_tts_provider
from app.services.tts.service import speak, voice_available

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/voice", tags=["voice"])

TTSProviderDep = Annotated[TTSProvider, Depends(get_tts_provider)]


class VoiceStatusOut(BaseModel):
    available: bool
    provider: str
    voice: str | None


@router.get("/status", response_model=VoiceStatusOut)
async def voice_status(provider: TTSProviderDep) -> VoiceStatusOut:
    voice = await voice_available(provider)
    return VoiceStatusOut(available=voice is not None, provider=provider.name, voice=voice)


@router.get(
    "/speech",
    response_class=Response,
    responses={
        200: {"content": {"audio/wav": {}, "audio/mpeg": {}}},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
)
# Alto: toda una universidad puede compartir la misma IP pública; lo repetido sale de la caché.
@limiter.limit("600/minute")
async def voice_speech(
    request: Request,
    provider: TTSProviderDep,
    text: Annotated[str, Query(min_length=1, max_length=600)],
) -> Response:
    clean = clean_speech_text(text)
    if not clean:
        raise AppError(422, "EMPTY_TEXT", "No hay texto para decir.")
    if await voice_available(provider) is None:
        raise AppError(503, "VOICE_UNAVAILABLE", "La voz del servidor no está disponible.")
    try:
        speech = await speak(provider, clean)
    except TTSError as exc:
        log.warning("No se pudo generar la voz: %s", exc)
        raise AppError(
            503, "VOICE_UNAVAILABLE", "La voz del servidor no está disponible."
        ) from None
    return Response(
        content=speech.audio,
        media_type=speech.media_type,
        # Sin caché en el teléfono: si cambias TTS_VOICE, el cambio se escucha de inmediato.
        # El backend ya guarda el audio en memoria, así que repetir una frase es rápido.
        headers={"Cache-Control": "no-cache"},
    )
