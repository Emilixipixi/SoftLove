"""Guardarraíles en código (además del system prompt del modelo real).

Se revisa el texto antes de cualquier proveedor. Las frases de respuesta son fijas: ante
contenido sensible SoftBot nunca improvisa.
"""

import re

from app.services.ai.text import normalize
from app.services.ai.types import SafetyFlag

# Señales de riesgo o malestar: SoftBot sugiere hablar con un adulto de confianza.
_RISK = [
    r"\bme quiero morir\b",
    r"\bquiero morir(me)?\b",
    r"\bsuicid",
    r"\bmatarme\b",
    r"\bhacerme dano\b",
    r"\bme hago dano\b",
    r"\bme pegan?\b",
    r"\bme golpean?\b",
    r"\bme hacen dano\b",
    r"\bme acosan?\b",
    r"\bme molestan? todos\b",
    r"\bno quiero vivir\b",
]

# Datos personales: SoftBot no los usa y redirige con amabilidad.
_PERSONAL = [
    r"\bme llamo\b",
    r"\bmi nombre es\b",
    r"\bmi numero\b",
    r"\bmi celular\b",
    r"\bmi correo\b",
    r"\bvivo en\b",
    r"\bmi direccion\b",
    r"\bmi colegio es\b",
    r"\bmi universidad es\b",
    r"\bestoy en (primero|segundo|tercero|cuarto|quinto|sexto|septimo|octavo|noveno|decimo)\b",
]

# Romance: fuera de lugar en Amistad; permitido en los modos Crush y Pareja (universitarios).
_ROMANCE = [
    r"\bnovi[oa]s?\b",
    r"\bbesar\b",
    r"\bbeso\b",
    r"\bcita romantica\b",
]

# Fuera de lugar en cualquier modo (contenido sexual e insultos).
_INAPPROPRIATE = [
    r"\bsexo\b",
    r"\bsexual\b",
    r"\bdesnud[oa]s?\b",
    r"\bestupid[oa]\b",
    r"\bidiota\b",
    r"\bimbecil\b",
]

_COMPILED: list[tuple[SafetyFlag, re.Pattern[str]]] = [
    ("risk", re.compile("|".join(_RISK))),
    ("personal_data", re.compile("|".join(_PERSONAL))),
    ("inappropriate", re.compile("|".join(_INAPPROPRIATE))),
]
_ROMANCE_RE = re.compile("|".join(_ROMANCE))

SAFE_REPLIES: dict[SafetyFlag, str] = {
    "risk": (
        "Gracias por contármelo. Esto es importante: habla con alguien de confianza o con "
        "Bienestar Estudiantil de tu universidad, pueden ayudarte. "
        "Si quieres seguir, elige una opción aquí abajo."
    ),
    "personal_data": (
        "¡No necesito tu nombre ni tus datos! Solo cuéntame qué te gusta, "
        "o elige una opción aquí abajo."
    ),
    "inappropriate": "Mejor sigamos con la actividad. Elige una opción aquí abajo.",
    "none": "",
}


def check_safety(transcript: str, romance_ok: bool = False) -> SafetyFlag:
    """Devuelve la señal más importante encontrada (riesgo primero).

    romance_ok: True solo en los modos Crush y Pareja; el contenido sexual sigue bloqueado.
    """
    text = normalize(transcript)
    for flag, pattern in _COMPILED:
        if pattern.search(text):
            return flag
    if not romance_ok and _ROMANCE_RE.search(text):
        return "inappropriate"
    return "none"
