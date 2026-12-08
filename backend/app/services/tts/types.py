"""Interfaz común de las voces de SoftBot generadas en el servidor."""

from dataclasses import dataclass
from typing import Protocol


class TTSError(Exception):
    """Fallo al generar la voz. Nunca incluye el texto."""


@dataclass(frozen=True)
class Speech:
    audio: bytes
    media_type: str


class TTSProvider(Protocol):
    name: str

    def voice_name(self) -> str | None:
        """Nombre de la voz que se usará, o None si no hay ninguna disponible."""
        ...

    def synthesize(self, text: str) -> Speech:
        """Bloqueante: se llama desde un hilo aparte."""
        ...


class NoTTSProvider:
    name = "none"

    def voice_name(self) -> str | None:
        return None

    def synthesize(self, text: str) -> Speech:
        raise TTSError("Sin voz en el servidor")
