"""Revisión de cada pregunta que propone la IA: tema permitido, abierta y sin el signo."""

import re
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models.enums import QuestionCategory
from app.services.ai.safety import check_safety
from app.services.ai.text import normalize
from app.services.screen_duo.modes import DuoMode, is_romantic
from app.services.screen_duo.question import DuoQuestion
from app.services.screen_duo.zodiac import mentions_zodiac

# Romance: prohibido en Amistad, permitido en Crush y Pareja (texto normalizado).
_FORBIDDEN_ROMANCE = re.compile(
    r"\b("
    r"pareja|novi[oa]s?|enamor\w*|romanc\w*|romantic\w*|bes[oa]r?|besos|cita|ligar|coquete\w*|"
    r"atraccion|atractiv\w*|guap[oa]s?"
    r")\b"
)

# Temas que nunca se preguntan, en ningún modo (texto normalizado).
_FORBIDDEN = re.compile(
    r"\b("
    r"fe[oa]s?|cuerpo|peso|gord[oa]s?|flac[oa]s?|desnud\w*|cama|"
    r"religion\w*|dios|iglesia|reza\w*|politic\w*|presidente|partido|"
    r"familia\w*|papa|mama|padres?|madre|herman[oa]s?|"
    r"salud|enferm\w*|medic\w*|depresi\w*|ansiedad|droga\w*|alcohol|cerveza|fumar|sexo|sexual\w*|"
    r"dinero|plata|sueldo|direccion|vives|barrio|colegio|universidad|curso|edad|anos tienes|"
    r"nombre|telefono|"
    r"celular|correo|instagram|usuario"
    r")\b"
)


def is_safe_text(text: str, mode: DuoMode = "amistad") -> bool:
    romance_ok = is_romantic(mode)
    norm = normalize(text)
    if check_safety(text, romance_ok=romance_ok) != "none" or _FORBIDDEN.search(norm):
        return False
    return romance_ok or _FORBIDDEN_ROMANCE.search(norm) is None


class _ToolQuestion(BaseModel):
    category: QuestionCategory
    prompt: str = Field(min_length=8, max_length=100)


_OPEN_WORDS = re.compile(r"\b(que|cual|cuales|quien|quienes|donde|cuando|cuanto|cuantos|cuantas)\b")


def is_closed_or_why(prompt: str) -> bool:
    """True si pide explicar ("por qué", "cómo") o solo da opciones ("¿Playa o montaña?")."""
    norm = normalize(prompt)
    if re.search(r"\bpor que\b|\bcomo\b", norm):
        return True
    return " o " in f" {norm} " and _OPEN_WORDS.search(norm) is None


def validate_generated(data: Any, mode: DuoMode = "amistad") -> DuoQuestion | None:
    """Devuelve la pregunta si cumple todos los límites; si no, None (se usará el banco)."""
    try:
        parsed = _ToolQuestion.model_validate(data)
    except ValidationError:
        return None
    prompt = parsed.prompt.strip()
    if not is_safe_text(prompt, mode):
        return None
    # La del signo zodiacal ya va fija al inicio: no se repite.
    if mentions_zodiac(prompt):
        return None
    # Abiertas y sin pedir explicaciones: se descartan "¿esto o aquello?" y "por qué".
    if is_closed_or_why(prompt):
        return None
    return DuoQuestion(prompt=prompt, category=parsed.category, source="ia")


def validate_set(data: Any, mode: DuoMode = "amistad") -> list[DuoQuestion]:
    items = data.get("questions") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return []
    valid: list[DuoQuestion] = []
    for item in items:
        question = validate_generated(item, mode)
        if question is not None and all(q.prompt != question.prompt for q in valid):
            valid.append(question)
    return valid
