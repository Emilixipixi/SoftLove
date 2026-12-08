"""Proveedor de IA de demostración: reglas y palabras clave, sin conexión ni costo."""

import hashlib
import re

from app.services.ai.text import normalize
from app.services.ai.types import Interpretation, OptionContext, QuestionContext

_ORDINALS: dict[str, int] = {
    "primera": 0,
    "primero": 0,
    "segunda": 1,
    "segundo": 1,
    "tercera": 2,
    "tercero": 2,
    "cuarta": 3,
    "cuarto": 3,
    "quinta": 4,
    "quinto": 4,
}

CONFIRM_TEMPLATES = (
    "¡{label}! Buena elección, anotado.",
    "¡{label}! Me encanta.",
    "¡Anotado: {label}!",
    "¡{label}! Eso suena genial.",
)
NOT_UNDERSTOOD = "Mmm, no te entendí bien. ¿Me lo repites?"


def confirm_reply(label: str) -> str:
    # Elección estable (misma opción, misma frase) para que las respuestas sean predecibles.
    digest = hashlib.sha256(label.encode()).digest()[0]
    return CONFIRM_TEMPLATES[digest % len(CONFIRM_TEMPLATES)].format(label=label)


def _phrases(option: OptionContext) -> set[str]:
    phrases = {normalize(k) for k in option.keywords}
    phrases.add(normalize(option.label))
    return {p for p in phrases if p}


def _score(text: str, option: OptionContext) -> int:
    """Largo de la frase clave más larga que aparece como palabra completa."""
    best = 0
    for phrase in _phrases(option):
        if re.search(rf"\b{re.escape(phrase)}\b", text):
            best = max(best, len(phrase))
    return best


def _ordinal(text: str, options: tuple[OptionContext, ...]) -> OptionContext | None:
    if re.search(r"\bla ultima\b|\bel ultimo\b", text):
        return options[-1]
    for word, index in _ORDINALS.items():
        if re.search(rf"\b{word}\b", text) and index < len(options):
            return options[index]
    return None


class MockAIProvider:
    name = "mock"

    async def interpret(self, question: QuestionContext, transcript: str) -> Interpretation:
        text = normalize(transcript)
        if not text:
            return Interpretation(confidence=0, softbot_reply=NOT_UNDERSTOOD)

        scored = sorted(
            ((_score(text, o), o) for o in question.options), key=lambda pair: pair[0], reverse=True
        )
        best_score, best = scored[0]
        second_score = scored[1][0] if len(scored) > 1 else 0

        if best_score == 0:
            by_position = _ordinal(text, question.options)
            if by_position is None:
                return Interpretation(confidence=0, softbot_reply=NOT_UNDERSTOOD)
            return Interpretation(
                option_id=by_position.id,
                confidence=0.8,
                softbot_reply=confirm_reply(by_position.label),
            )

        if second_score == 0:
            confidence = 0.9
        elif best_score > second_score + 2:
            confidence = 0.75
        else:
            # Menciona dos opciones casi igual: mejor preguntar de nuevo.
            return Interpretation(option_id=best.id, confidence=0.4, softbot_reply=NOT_UNDERSTOOD)

        return Interpretation(
            option_id=best.id, confidence=confidence, softbot_reply=confirm_reply(best.label)
        )
