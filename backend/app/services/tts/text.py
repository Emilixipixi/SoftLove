"""Limpieza del texto antes de enviarlo a un motor de voz."""

import re

_SPACES = re.compile(r"\s+")
# "¡Holaaa!" o "¡Wooow!": los motores de voz los leen raro; se dice "¡Hola!" y "¡Wow!".
_STRETCHED = re.compile(r"([^\W\d_])\1{2,}")  # solo letras: "1000" no se toca


def clean_speech_text(text: str, max_chars: int = 300) -> str:
    text = _STRETCHED.sub(r"\1", text)
    return _SPACES.sub(" ", text).strip()[:max_chars]
