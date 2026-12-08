"""Normalización y limpieza del texto transcrito antes de interpretarlo."""

import re
import unicodedata

MAX_TRANSCRIPT_CHARS = 300

_EMAIL = re.compile(r"\S+@\S+")
_URL = re.compile(r"(https?://|www\.)\S+", re.IGNORECASE)
# Secuencias de 3 o más dígitos (teléfonos, cédulas), aunque tengan espacios o guiones.
_DIGITS = re.compile(r"\d[\d\s\-.]{2,}\d|\d{3,}")
_SPACES = re.compile(r"\s+")


def sanitize_transcript(text: str) -> str:
    """Quita correos, enlaces y números largos, y recorta. Lo que sale es lo único que ve la IA."""
    cleaned = _EMAIL.sub(" ", text)
    cleaned = _URL.sub(" ", cleaned)
    cleaned = _DIGITS.sub(" ", cleaned)
    cleaned = _SPACES.sub(" ", cleaned).strip()
    return cleaned[:MAX_TRANSCRIPT_CHARS]


def normalize(text: str) -> str:
    """Minúsculas, sin tildes ni signos: para comparar palabras clave."""
    decomposed = unicodedata.normalize("NFKD", text.lower())
    without_marks = "".join(c for c in decomposed if not unicodedata.combining(c))
    return _SPACES.sub(" ", re.sub(r"[^a-z0-9ñ ]", " ", without_marks)).strip()
