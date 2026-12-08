"""Voz de SoftBot generada en el servidor (TTS) detrás de una interfaz intercambiable.

- windows: voces en español instaladas en Windows (System.Speech). Sin costo ni claves.
- openai: voz natural con la API de OpenAI (la clave vive solo en el backend).
- azure: voces neuronales de Microsoft (es-EC Andrea o Luis), gratis en el plan F0.
- elevenlabs: las voces más naturales; el ID de la voz se copia de su biblioteca de voces.
- none: sin voz en el servidor; el teléfono usa la voz del navegador.

Solo se sintetizan textos de SoftBot, nunca lo que dice el estudiante.
"""

import logging
import os
from functools import lru_cache

from app.core.config import get_settings
from app.services.tts.azure import AzureTTSProvider
from app.services.tts.elevenlabs import ELEVENLABS_DEFAULT_MODEL, ElevenLabsTTSProvider
from app.services.tts.openai import OpenAITTSProvider
from app.services.tts.text import clean_speech_text
from app.services.tts.types import NoTTSProvider, Speech, TTSError, TTSProvider
from app.services.tts.windows import WindowsTTSProvider

__all__ = [
    "ELEVENLABS_DEFAULT_MODEL",
    "AzureTTSProvider",
    "ElevenLabsTTSProvider",
    "NoTTSProvider",
    "OpenAITTSProvider",
    "Speech",
    "TTSError",
    "TTSProvider",
    "WindowsTTSProvider",
    "clean_speech_text",
    "get_tts_provider",
]

log = logging.getLogger(__name__)


def _build(choice: str) -> TTSProvider | None:
    settings = get_settings()
    key, voice, timeout = settings.tts_api_key, settings.tts_voice, settings.tts_timeout_seconds
    if choice == "windows":
        return WindowsTTSProvider(voice, timeout)
    if choice == "openai" and key:
        return OpenAITTSProvider(key, settings.tts_model, voice, timeout)
    if choice == "azure" and key:
        return AzureTTSProvider(
            key, settings.tts_region, voice, settings.tts_rate, settings.tts_pitch, timeout
        )
    if choice == "elevenlabs" and key and voice:
        return ElevenLabsTTSProvider(key, voice, settings.tts_model, timeout)
    return None


_NEEDS = {"openai": "TTS_API_KEY", "azure": "TTS_API_KEY", "elevenlabs": "TTS_API_KEY o TTS_VOICE"}


@lru_cache
def get_tts_provider() -> TTSProvider:
    choice = get_settings().tts_provider
    if choice == "auto":
        choice = "windows" if os.name == "nt" else "none"
    provider = _build(choice)
    if provider is not None:
        return provider
    if choice in _NEEDS:
        log.warning(
            "TTS_PROVIDER=%s sin %s: el teléfono usará la voz del navegador", choice, _NEEDS[choice]
        )
    return NoTTSProvider()
