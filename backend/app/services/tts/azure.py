"""Voces neuronales de Microsoft Azure (es-EC Andrea o Luis), gratis en el plan F0."""

from xml.sax.saxutils import escape as xml_escape

import httpx

from app.services.tts.types import Speech, TTSError

_ATTR = {"'": "&apos;", '"': "&quot;"}


class AzureTTSProvider:
    """Voces neuronales de Azure Speech por REST (sin librerías extra).

    El texto va dentro de SSML con un poco más de velocidad y tono: así suena alegre y
    conversado, no leído. El texto se escapa para que nunca se interprete como SSML.
    """

    name = "azure"

    def __init__(
        self,
        api_key: str,
        region: str,
        voice: str,
        rate: str,
        pitch: str,
        timeout: float,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
        self._voice = voice or "es-EC-AndreaNeural"
        self._rate = rate
        self._pitch = pitch
        self._timeout = timeout
        self._transport = transport

    def voice_name(self) -> str | None:
        return self._voice

    def ssml(self, text: str) -> str:
        lang = "-".join(self._voice.split("-")[:2]) or "es-EC"
        voice = xml_escape(self._voice, _ATTR)
        return (
            f"<speak version='1.0' xml:lang='{lang}'><voice name='{voice}'>"
            f"<prosody rate='{self._rate}' pitch='{self._pitch}'>{xml_escape(text)}</prosody>"
            "</voice></speak>"
        )

    def synthesize(self, text: str) -> Speech:
        try:
            with httpx.Client(timeout=self._timeout, transport=self._transport) as client:
                response = client.post(
                    self._url,
                    headers={
                        "Ocp-Apim-Subscription-Key": self._api_key,
                        "Content-Type": "application/ssml+xml",
                        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
                        "User-Agent": "SoftLove",
                    },
                    content=self.ssml(text).encode("utf-8"),
                )
                response.raise_for_status()
        except httpx.HTTPError as exc:
            raise TTSError(f"Fallo de Azure TTS: {type(exc).__name__}") from None
        if not response.content:
            raise TTSError("Audio vacío")
        return Speech(response.content, "audio/mpeg")
