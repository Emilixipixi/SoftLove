"""Voz natural con la API de OpenAI (la clave vive solo en el backend)."""

import httpx

from app.services.tts.types import Speech, TTSError

_OPENAI_STYLE = "Habla en español latinoamericano, alegre y amigable, como un robot simpático."


class OpenAITTSProvider:
    name = "openai"
    url = "https://api.openai.com/v1/audio/speech"

    def __init__(
        self,
        api_key: str,
        model: str,
        voice: str,
        timeout: float,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._voice = voice or "coral"
        self._timeout = timeout
        self._transport = transport

    def voice_name(self) -> str | None:
        return self._voice

    def synthesize(self, text: str) -> Speech:
        try:
            with httpx.Client(timeout=self._timeout, transport=self._transport) as client:
                response = client.post(
                    self.url,
                    headers={"Authorization": f"Bearer {self._api_key}"},
                    json={
                        "model": self._model,
                        "voice": self._voice,
                        "input": text,
                        "response_format": "mp3",
                        "instructions": _OPENAI_STYLE,
                    },
                )
                response.raise_for_status()
        except httpx.HTTPError as exc:
            raise TTSError(f"Fallo de OpenAI TTS: {type(exc).__name__}") from None
        return Speech(response.content, "audio/mpeg")
