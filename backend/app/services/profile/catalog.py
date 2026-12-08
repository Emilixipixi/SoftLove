"""Perfil personal de la sesión, calculado de forma determinística.

Cada opción aporta rasgos (trait_tags). Se suman, se ordenan y los dos más fuertes
forman el título. La IA (Fase 5) solo redactará la frase de SoftBot sobre este perfil.
Todos los textos son neutros en género.
"""

from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass

# Orden fijo para desempatar de forma estable.
TRAIT_ORDER: tuple[str, ...] = (
    "aventura",
    "creatividad",
    "musica",
    "social",
    "calma",
    "deporte",
    "tecnologia",
    "curiosidad",
    "humor",
)

TRAIT_LABEL: dict[str, str] = {
    "aventura": "Aventura",
    "creatividad": "Creatividad",
    "musica": "Música",
    "social": "Vida social",
    "calma": "Calma",
    "deporte": "Deporte",
    "tecnologia": "Tecnología",
    "curiosidad": "Curiosidad",
    "humor": "Humor",
}

_BASE: dict[str, str] = {
    "aventura": "Espíritu aventurero",
    "creatividad": "Mente creativa",
    "musica": "Alma musical",
    "social": "Energía social",
    "calma": "Calma total",
    "deporte": "Energía deportiva",
    "tecnologia": "Mente tech",
    "curiosidad": "Curiosidad infinita",
    "humor": "Chispa de humor",
}

_FLAVOR: dict[str, str] = {
    "aventura": "ganas de aventura",
    "creatividad": "toque creativo",
    "musica": "ritmo propio",
    "social": "buena onda con todos",
    "calma": "mucha calma",
    "deporte": "pilas de deportista",
    "tecnologia": "lado tech",
    "curiosidad": "mente curiosa",
    "humor": "mucho humor",
}


@dataclass(frozen=True)
class TraitScore:
    key: str
    label: str
    percent: int


@dataclass(frozen=True)
class Profile:
    key: str
    title: str
    traits: tuple[TraitScore, ...]


def _rank(counts: Counter[str]) -> list[str]:
    known = [t for t in TRAIT_ORDER if counts.get(t, 0) > 0]
    return sorted(known, key=lambda t: (-counts[t], TRAIT_ORDER.index(t)))


def compute_profile(trait_tags_per_answer: Iterable[Iterable[str]]) -> Profile:
    counts: Counter[str] = Counter()
    for tags in trait_tags_per_answer:
        counts.update(t for t in tags if t in TRAIT_LABEL)

    ranked = _rank(counts)
    # Completa con el orden fijo si hay menos de dos rasgos (caso extremo).
    for t in TRAIT_ORDER:
        if len(ranked) >= 2:
            break
        if t not in ranked:
            ranked.append(t)

    top, second = ranked[0], ranked[1]
    best = max(counts.values(), default=1) or 1
    traits = tuple(
        TraitScore(key=t, label=TRAIT_LABEL[t], percent=round(100 * counts.get(t, 0) / best))
        for t in ranked[:3]
    )
    return Profile(
        key=f"{top}__{second}", title=f"{_BASE[top]} con {_FLAVOR[second]}", traits=traits
    )
