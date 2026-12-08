"""Afinidad de amistad entre dos estudiantes (Modo Dúo), calculada de forma determinística.

Por cada pregunta respondida por ambos:
    coincidencia = 1.0 si eligieron la misma opción
                 = 0.5 si sus opciones comparten alguna etiqueta de afinidad
                 = 0.0 en otro caso
    afinidad = round(100 * suma(peso * coincidencia) / suma(peso))

La IA no decide el porcentaje: así es consistente y explicable. Al otro estudiante solo se le
muestran los puntos en común (misma opción) y el tema de las diferencias, nunca sus respuestas.
Lenguaje 100 % de amistad.
"""

from collections import Counter
from dataclasses import dataclass, field
from decimal import Decimal

from app.models.enums import QuestionCategory


@dataclass(frozen=True)
class Answer:
    question_id: str
    position: int
    category: QuestionCategory
    weight: Decimal
    option_id: str
    option_label: str
    option_icon: str
    affinity_tags: tuple[str, ...]


@dataclass(frozen=True)
class CommonInterest:
    category_label: str
    label: str
    icon: str


@dataclass(frozen=True)
class DuoResult:
    affinity: int
    common: tuple[CommonInterest, ...]
    differences: tuple[str, ...]
    suggestion: str
    softbot_message: str

    def as_dict(self) -> dict[str, object]:
        return {
            "affinity": self.affinity,
            "common": [
                {"category_label": c.category_label, "label": c.label, "icon": c.icon}
                for c in self.common
            ],
            "differences": list(self.differences),
            "suggestion": self.suggestion,
            "softbot_message": self.softbot_message,
        }


CATEGORY_LABEL: dict[QuestionCategory, str] = {
    QuestionCategory.MUSIC: "Música",
    QuestionCategory.MOVIES_SERIES: "Películas y series",
    QuestionCategory.ACTIVITIES: "Tiempo libre",
    QuestionCategory.HOBBIES: "Por aprender",
    QuestionCategory.PERSONALITY: "Personalidad",
    QuestionCategory.ENTERTAINMENT: "Entretenimiento",
    QuestionCategory.GENERAL: "Gustos",
}

# Diferencias contadas como algo positivo, solo por tema (nunca qué eligió cada uno).
DIFFERENCE_TEXT: dict[QuestionCategory, str] = {
    QuestionCategory.MUSIC: "En música tienen gustos distintos: pueden recomendarse canciones.",
    QuestionCategory.MOVIES_SERIES: "Ven películas distintas: ideal para descubrir algo nuevo.",
    QuestionCategory.ACTIVITIES: "Usan su tiempo libre de forma distinta: pueden enseñarse algo.",
    QuestionCategory.HOBBIES: "Quieren aprender cosas distintas: pueden enseñarse mutuamente.",
    QuestionCategory.PERSONALITY: "Tienen estilos distintos y eso hace que se complementen.",
    QuestionCategory.ENTERTAINMENT: "Ven contenido distinto: compartan sus favoritos.",
    QuestionCategory.GENERAL: "Tienen gustos distintos: eso hace la amistad más interesante.",
}

SUGGESTIONS: dict[str, str] = {
    "activo": "Jugar un partido o salir a caminar entre clases.",
    "aire_libre": "Organizar una caminata o una tarde en el parque con el grupo.",
    "ambiente": "Armar un juego para todo el grupo entre clases.",
    "arte": "Crear algo juntos: un dibujo, un video o una canción.",
    "dulce": "Compartir un postre en la cafetería.",
    "salado": "Compartir un snack entre clases.",
    "picante": "Probar juntos el snack más picante de la cafetería.",
    "emocion": "Ver una película de acción o misterio y comentarla.",
    "energia": "Armar una playlist con energía para el grupo.",
    "grupo": "Organizar una salida con más amigos.",
    "historias": "Recomendarse una serie o un podcast.",
    "ideas": "Inventar juntos un proyecto para la clase.",
    "imaginacion": "Inventar juntos una historia de ciencia ficción.",
    "lider": "Organizar juntos una actividad para la clase.",
    "ligero": "Ver una comedia o una película animada con amigos.",
    "manos": "Preparar juntos una receta sencilla.",
    "mundo": "Practicar un idioma con canciones o videos.",
    "montana": "Planear un paseo soñado por la Sierra.",
    "naturaleza": "Planear un paseo soñado por la naturaleza de Ecuador.",
    "pantalla": "Jugar un videojuego o ver videos juntos.",
    "playa": "Planear un paseo soñado a la playa con el grupo.",
    "ritmo": "Armar una playlist compartida.",
    "tranquilo": "Una tarde tranquila de películas o lectura.",
}
DEFAULT_SUGGESTION = "Contarse sus gustos y descubrir algo nuevo juntos."

MAX_COMMON = 6
MAX_DIFFERENCES = 2


def softbot_message(affinity: int) -> str:
    if affinity >= 80:
        return "¡Wow! Tienen muchísimo en común. ¡Se nota que la pueden pasar genial juntos!"
    if affinity >= 60:
        return "¡Tienen bastante en común! Y lo que es distinto también suma."
    if affinity >= 40:
        return "Tienen cosas en común y otras distintas: perfecto para descubrir cosas nuevas."
    return "¡Son bien distintos y eso es genial! Tienen mucho que enseñarse."


@dataclass
class _Tally:
    total: Decimal = Decimal(0)
    score: Decimal = Decimal(0)
    common: list[CommonInterest] = field(default_factory=list)
    differences: list[str] = field(default_factory=list)
    difference_topics: set[QuestionCategory] = field(default_factory=set)
    tag_weight: Counter[str] = field(default_factory=Counter)

    def add(self, x: Answer, y: Answer) -> None:
        self.total += x.weight
        if x.option_id == y.option_id:
            self.score += x.weight
            if len(self.common) < MAX_COMMON:
                self.common.append(
                    CommonInterest(CATEGORY_LABEL[x.category], x.option_label, x.option_icon)
                )
            for tag in x.affinity_tags:
                self.tag_weight[tag] += int(x.weight * 100)
            return
        shared = set(x.affinity_tags) & set(y.affinity_tags)
        if shared:
            self.score += x.weight / 2
            for tag in shared:
                self.tag_weight[tag] += int(x.weight * 50)
            return
        if x.category not in self.difference_topics and len(self.differences) < MAX_DIFFERENCES:
            self.difference_topics.add(x.category)
            self.differences.append(DIFFERENCE_TEXT[x.category])

    def suggestion(self) -> str:
        # La etiqueta con más peso en común decide la actividad; empate por orden alfabético.
        best = sorted(self.tag_weight.items(), key=lambda t: (-t[1], t[0]))
        return next((SUGGESTIONS[t] for t, _ in best if t in SUGGESTIONS), DEFAULT_SUGGESTION)


def compute_affinity(a: list[Answer], b: list[Answer]) -> DuoResult:
    by_question = {x.question_id: x for x in b}
    pairs = sorted(
        ((x, by_question[x.question_id]) for x in a if x.question_id in by_question),
        key=lambda p: (-p[0].weight, p[0].position),
    )
    tally = _Tally()
    for x, y in pairs:
        tally.add(x, y)
    affinity = round(100 * tally.score / tally.total) if tally.total else 0
    return DuoResult(
        affinity=affinity,
        common=tuple(tally.common),
        differences=tuple(tally.differences),
        suggestion=tally.suggestion(),
        softbot_message=softbot_message(affinity),
    )
