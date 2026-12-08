"""Pregunta fija del Dúo en pantalla: el signo zodiacal (pedido de Emilio, 3 de diciembre de 2026).

Va primero en todos los modos (Amistad, Crush y Pareja). Su compatibilidad se calcula aquí, sin
IA y siempre igual, con la regla clásica de los elementos: es un juego, no una predicción.
El signo no se guarda: vive en memoria como el resto de la partida.
"""

from dataclasses import dataclass

from app.models.enums import QuestionCategory
from app.services.ai.text import normalize

ZODIAC_PROMPT = "¿Cuál es tu signo zodiacal?"
ZODIAC_CATEGORY = QuestionCategory.PERSONALITY

# Nombre para mostrar y elemento de cada signo.
SIGNS: dict[str, tuple[str, str]] = {
    "aries": ("Aries", "fuego"),
    "tauro": ("Tauro", "tierra"),
    "geminis": ("Géminis", "aire"),
    "cancer": ("Cáncer", "agua"),
    "leo": ("Leo", "fuego"),
    "virgo": ("Virgo", "tierra"),
    "libra": ("Libra", "aire"),
    "escorpio": ("Escorpio", "agua"),
    "sagitario": ("Sagitario", "fuego"),
    "capricornio": ("Capricornio", "tierra"),
    "acuario": ("Acuario", "aire"),
    "piscis": ("Piscis", "agua"),
}
# Formas en que la gente los dice (o como los transcribe el reconocimiento de voz).
_ALIASES: dict[str, str] = {
    "escorpion": "escorpio",
    "scorpio": "escorpio",
    "geminy": "geminis",
    "gemini": "geminis",
    "sagitaria": "sagitario",
    "capri": "capricornio",
    "pisis": "piscis",
    "picis": "piscis",
    "acuaria": "acuario",
}
# Elementos que se llevan bien entre sí en la astrología popular.
_FRIENDLY = {frozenset({"fuego", "aire"}), frozenset({"tierra", "agua"})}


def is_zodiac_question(prompt: str) -> bool:
    return prompt == ZODIAC_PROMPT


def mentions_zodiac(text: str) -> bool:
    """Para descartar preguntas de la IA que repitan la del signo."""
    norm = normalize(text)
    return "signo" in norm or "zodia" in norm or "horoscopo" in norm


def parse_sign(text: str) -> str | None:
    """Encuentra el signo en la respuesta ("soy Leo", "escorpión", "géminis")."""
    for word in normalize(text).split():
        key = _ALIASES.get(word, word)
        if key in SIGNS:
            return key
    return None


@dataclass(frozen=True)
class ZodiacMatch:
    similarity: float
    common: str | None
    reply: str


def zodiac_match(answer_a: str, answer_b: str) -> ZodiacMatch | None:
    """Compatibilidad por signo y elemento. None si alguno no dijo un signo reconocible."""
    a, b = parse_sign(answer_a), parse_sign(answer_b)
    if a is None or b is None:
        return None
    name_a, element_a = SIGNS[a]
    name_b, element_b = SIGNS[b]
    if a == b:
        return ZodiacMatch(
            1.0, f"los dos son {name_a}", f"¡Los dos son {name_a}! Se entienden sin hablar."
        )
    if element_a == element_b:
        return ZodiacMatch(
            0.9,
            f"signos de {element_a}",
            f"{name_a} y {name_b}: los dos son de {element_a}. ¡Misma energía!",
        )
    if frozenset({element_a, element_b}) in _FRIENDLY:
        return ZodiacMatch(
            0.75,
            f"{element_a} y {element_b}",
            f"{name_a} y {name_b}: {element_a} y {element_b} se llevan muy bien.",
        )
    return ZodiacMatch(
        0.45,
        None,
        f"{name_a} y {name_b}: muy distintos, y eso los hace interesantes.",
    )
