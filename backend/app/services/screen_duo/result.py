"""Resultado del Dúo en pantalla: porcentaje con curva, detalle por pregunta y sugerencia."""

from dataclasses import dataclass

from app.core.errors import AppError
from app.services.compatibility.affinity import CATEGORY_LABEL, DIFFERENCE_TEXT
from app.services.screen_duo.modes import final_message, is_romantic, suggestion
from app.services.screen_duo.store import TOTAL_QUESTIONS, ScreenDuo

# El porcentaje que se muestra va de AFFINITY_MIN a 100: las preguntas abiertas casi nunca
# tienen respuestas iguales y el promedio directo daba resultados muy bajos.
AFFINITY_MIN = 50
ANSWER_FLOOR = 0.25


def displayed_affinity(raw: float) -> int:
    """Promedio de 0 a 1 convertido al porcentaje que se muestra (de AFFINITY_MIN a 100)."""
    return round(AFFINITY_MIN + (100 - AFFINITY_MIN) * min(1.0, max(0.0, raw)))


@dataclass(frozen=True)
class CommonItem:
    topic: str
    label: str


@dataclass(frozen=True)
class QuestionDetail:
    """Detalle por pregunta. Sin lo que dijeron: eso solo lo guarda el navegador de esa PC."""

    index: int
    prompt: str
    topic: str
    similarity: int
    common: str | None
    comment: str


@dataclass(frozen=True)
class ScreenDuoResult:
    affinity: int
    details: list[QuestionDetail]
    common: list[CommonItem]
    differences: list[str]
    suggestion: str
    softbot_message: str


def _details(duo: ScreenDuo) -> list[QuestionDetail]:
    return [
        QuestionDetail(
            index=i,
            prompt=question.prompt,
            topic=CATEGORY_LABEL[question.category],
            similarity=round(duo.scores[i] * 100),
            common=duo.commons.get(i),
            comment=duo.comments.get(i, ""),
        )
        for i, question in enumerate(duo.questions, start=1)
    ]


def _differences(duo: ScreenDuo) -> list[str]:
    # En Crush y Pareja no se destacan diferencias: el resultado siempre suma.
    if is_romantic(duo.mode):
        return []
    differences: list[str] = []
    for i, question in enumerate(duo.questions, start=1):
        text = DIFFERENCE_TEXT[question.category]
        if duo.scores[i] < 0.34 and len(differences) < 2 and text not in differences:
            differences.append(text)
    return differences


def _best_category(duo: ScreenDuo) -> str | None:
    best = max(
        enumerate(duo.questions, start=1), key=lambda item: duo.scores[item[0]], default=None
    )
    return best[1].category.value if best else None


def compute_result(duo: ScreenDuo) -> ScreenDuoResult:
    if len(duo.scores) < TOTAL_QUESTIONS:
        raise AppError(409, "SCREEN_DUO_NOT_FINISHED", "Todavía faltan respuestas.")
    average = sum(duo.scores.values()) / TOTAL_QUESTIONS
    common = [
        CommonItem(CATEGORY_LABEL[question.category], duo.commons[i])
        for i, question in enumerate(duo.questions, start=1)
        if i in duo.commons
    ]
    return ScreenDuoResult(
        affinity=displayed_affinity(average),
        details=_details(duo),
        common=common,
        differences=_differences(duo),
        suggestion=suggestion(duo.mode, _best_category(duo)),
        # El mensaje de SoftBot usa el promedio directo, sin la curva del porcentaje.
        softbot_message=final_message(duo.mode, round(100 * average)),
    )
