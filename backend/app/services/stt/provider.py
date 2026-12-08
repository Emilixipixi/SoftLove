"""Voz a texto en el servidor (VITE_STT_MODE=server).

El audio llega en memoria, se transcribe y se descarta: nunca se escribe en disco ni en logs.
"""

from functools import lru_cache
from typing import Protocol

import httpx

from app.core.config import get_settings


class STTError(Exception):
    """Fallo del servicio de transcripción. Nunca incluye el audio ni el texto."""


class STTProvider(Protocol):
    name: str

    async def transcribe(self, audio: bytes, mime_type: str) -> str: ...


class MockSTTProvider:
    """Sin servicio real: no transcribe nada, así que el teléfono pasa a las tarjetas."""

    name = "mock"

    async def transcribe(self, audio: bytes, mime_type: str) -> str:
        return ""


_EXTENSIONS = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/mpeg": "mp3",
}


class OpenAISTTProvider:
    name = "openai"
    url = "https://api.openai.com/v1/audio/transcriptions"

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

    async def transcribe(self, audio: bytes, mime_type: str) -> str:
        base_type = mime_type.split(";")[0].strip()
        extension = _EXTENSIONS.get(base_type, "webm")
        try:
            async with httpx.AsyncClient(
                timeout=self._timeout, transport=self._transport
            ) as client:
                response = await client.post(
                    self.url,
                    headers={"Authorization": f"Bearer {self._api_key}"},
                    data={"model": self._model, "language": "es"},
                    files={"file": (f"turno.{extension}", audio, base_type or "audio/webm")},
                )
                response.raise_for_status()
                text = response.json().get("text", "")
        except (httpx.HTTPError, ValueError) as exc:
            raise STTError(f"Fallo al transcribir: {type(exc).__name__}") from None
        return text if isinstance(text, str) else ""


@lru_cache
def get_stt_provider() -> STTProvider:
    settings = get_settings()
    if settings.stt_provider == "openai" and settings.stt_api_key:
        return OpenAISTTProvider(
            settings.stt_api_key, settings.stt_model, settings.stt_timeout_seconds
        )
    return MockSTTProvider()
