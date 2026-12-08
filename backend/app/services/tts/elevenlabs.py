"""Voces de ElevenLabs: el ID de la voz se copia de su biblioteca de voces."""

import httpx

from app.services.tts.types import Speech, TTSError

# Modelo rápido de ElevenLabs: responde en menos de un segundo y gasta la mitad de créditos.
ELEVENLABS_DEFAULT_MODEL = "eleven_flash_v2_5"


def _elevenlabs_error(response: httpx.Response) -> str:
    """Motivo del error tal como lo da ElevenLabs (nunca incluye el texto que se pidió decir).

    Ayuda a saber qué pasó: clave sin permiso, voz solo para planes de pago, sin créditos, etc.
    """
    reason = ""
    try:
        detail = response.json().get("detail")
    except (ValueError, AttributeError):
        detail = None
    if isinstance(detail, dict):
        reason = f"{detail.get('status', '')} {detail.get('message', '')}".strip()
    elif isinstance(detail, str):
        reason = detail
    reason = reason[:200]
    return f"Fallo de ElevenLabs: HTTP {response.status_code}" + (f" ({reason})" if reason else "")


class ElevenLabsTTSProvider:
    """Voces de ElevenLabs por REST (sin librerías extra). La clave vive solo en el backend."""

    name = "elevenlabs"

    def __init__(
        self,
        api_key: str,
        voice_id: str,
        model: str,
        timeout: float,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._voice_id = voice_id
        # TTS_MODEL trae por defecto el de OpenAI: si no es de ElevenLabs, se usa el rápido.
        self._model = model if model.startswith("eleven_") else ELEVENLABS_DEFAULT_MODEL
        self._timeout = timeout
        self._transport = transport

    def voice_name(self) -> str | None:
        return self._voice_id or None

    def _post(self, client: httpx.Client, url: str, body: dict[str, object]) -> httpx.Response:
        return client.post(
            url,
            params={"output_format": "mp3_44100_128"},
            headers={"xi-api-key": self._api_key},
            json=body,
        )

    def synthesize(self, text: str) -> Speech:
        if not self._voice_id:
            raise TTSError("Falta el ID de la voz de ElevenLabs (TTS_VOICE)")
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{self._voice_id}"
        body: dict[str, object] = {
            "text": text,
            "model_id": self._model,
            "language_code": "es",
            # Algo de variación al hablar: suena más humano que una lectura plana.
            "voice_settings": {"stability": 0.4, "similarity_boost": 0.8},
        }
        try:
            with httpx.Client(timeout=self._timeout, transport=self._transport) as client:
                response = self._post(client, url, body)
                if response.status_code == 400:
                    # Algunos modelos o voces no aceptan forzar el idioma: se reintenta sin él.
                    body.pop("language_code")
                    response = self._post(client, url, body)
                if response.is_error:
                    raise TTSError(_elevenlabs_error(response))
        except httpx.HTTPError as exc:
            raise TTSError(f"Fallo de ElevenLabs: {type(exc).__name__}") from None
        if not response.content:
            raise TTSError("Audio vacío")
        return Speech(response.content, "audio/mpeg")
