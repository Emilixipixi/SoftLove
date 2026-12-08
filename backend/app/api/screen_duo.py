"""Dúo en pantalla: dos estudiantes juegan juntos en la misma PC, respondiendo con libertad.

Los apodos nunca llegan aquí: el navegador los pone en las frases de SoftBot.
"""

from functools import lru_cache
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request

from app.api.deps import SessionDep
from app.core.config import get_settings
from app.core.ratelimit import limiter, screen_duo_key
from app.schemas.public import ErrorResponse
from app.schemas.screen_duo import (
    AIStatusOut,
    DuoScreenAnswerOut,
    DuoScreenAnswerRequest,
    DuoScreenCommonOut,
    DuoScreenDetailOut,
    DuoScreenModesOut,
    DuoScreenQuestionOut,
    DuoScreenResultOut,
    DuoScreenStartOut,
    DuoScreenStartRequest,
)
from app.services.ai.openai import openai_model
from app.services.ai.structured import StructuredCallError
from app.services.compatibility.affinity import CATEGORY_LABEL
from app.services.events import get_event_by_code
from app.services.screen_duo import service
from app.services.screen_duo.generator import (
    AIQuestionGenerator,
    BankQuestionGenerator,
    QuestionGenerator,
    load_bank,
)
from app.services.screen_duo.judge import AIPairJudge, PairJudge

router = APIRouter(prefix="/api/v1/screen-duo", tags=["screen-duo"])

_ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    429: {"model": ErrorResponse},
}


def _vendor() -> Literal["anthropic", "openai"] | None:
    settings = get_settings()
    if settings.ai_api_key and settings.ai_provider in ("anthropic", "openai"):
        return settings.ai_provider
    return None


@lru_cache
def get_question_generator() -> QuestionGenerator | None:
    """Con IA configurada, la IA inventa las preguntas; si no, se usa el banco aprobado."""
    vendor = _vendor()
    if vendor is None:
        return None
    settings = get_settings()
    return AIQuestionGenerator(vendor, settings.ai_api_key, settings.ai_model, timeout=10)


@lru_cache
def get_pair_judge() -> PairJudge | None:
    """Con IA configurada, la IA compara las respuestas libres; si no, se compara por palabras."""
    vendor = _vendor()
    if vendor is None:
        return None
    settings = get_settings()
    return AIPairJudge(vendor, settings.ai_api_key, settings.ai_model, timeout=8)


GeneratorDep = Annotated[QuestionGenerator | None, Depends(get_question_generator)]
JudgeDep = Annotated[PairJudge | None, Depends(get_pair_judge)]


@router.get("/ai-status", response_model=AIStatusOut)
@limiter.limit("6/minute")
async def ai_status(request: Request, generator: GeneratorDep) -> AIStatusOut:
    """Diagnóstico: prueba la IA con una llamada pequeña y dice qué respondió el proveedor."""
    settings = get_settings()
    if generator is None:
        detail = (
            "Falta AI_API_KEY en el .env."
            if settings.ai_provider != "mock"
            else "AI_PROVIDER=mock: se usan las preguntas del banco."
        )
        return AIStatusOut(provider=settings.ai_provider, model=None, ok=False, detail=detail)
    model = (
        openai_model(settings.ai_model) if settings.ai_provider == "openai" else settings.ai_model
    )
    try:
        questions = await generator.generate_set(1)
    except StructuredCallError as exc:
        return AIStatusOut(provider=settings.ai_provider, model=model, ok=False, detail=str(exc))
    if not questions:
        return AIStatusOut(
            provider=settings.ai_provider,
            model=model,
            ok=False,
            detail="La IA respondió, pero su pregunta no pasó los límites. Prueba de nuevo.",
        )
    return AIStatusOut(
        provider=settings.ai_provider,
        model=model,
        ok=True,
        detail=f"Ejemplo: {questions[0].prompt}",
    )


@router.get("/modes/{event_code}", response_model=DuoScreenModesOut, responses=_ERRORS)
# Alto porque toda la universidad puede compartir la misma IP pública (el QR abre el Dúo).
@limiter.limit("300/minute")
async def modes(request: Request, event_code: str, session: SessionDep) -> DuoScreenModesOut:
    event = await get_event_by_code(session, event_code)
    service.check_event(event)
    return DuoScreenModesOut(event_name=event.name, modes=service.available_modes(event))


@router.post("", response_model=DuoScreenStartOut, status_code=201, responses=_ERRORS)
@limiter.limit("120/minute")
async def start(
    request: Request, body: DuoScreenStartRequest, session: SessionDep, generator: GeneratorDep
) -> DuoScreenStartOut:
    event = await get_event_by_code(session, body.event_code)
    service.check_event(event, body.mode)
    bank = BankQuestionGenerator(await load_bank(session, event))
    duo = service.store.create(event.id, bank, body.mode)
    return DuoScreenStartOut(
        session_id=duo.id,
        total_questions=service.TOTAL_QUESTIONS,
        event_name=event.name,
        ai_enabled=generator is not None,
        mode=duo.mode,
    )


@router.post(
    "/{session_id}/questions/{index}", response_model=DuoScreenQuestionOut, responses=_ERRORS
)
@limiter.limit("60/minute", key_func=screen_duo_key)
async def question(
    request: Request, session_id: str, index: int, generator: GeneratorDep
) -> DuoScreenQuestionOut:
    duo = service.store.get(session_id)
    q = await service.question_for(duo, index, generator)
    return DuoScreenQuestionOut(
        index=index, prompt=q.prompt, topic=CATEGORY_LABEL[q.category], source=q.source
    )


@router.post(
    "/{session_id}/questions/{index}/answer", response_model=DuoScreenAnswerOut, responses=_ERRORS
)
@limiter.limit("60/minute", key_func=screen_duo_key)
async def answer(
    request: Request, session_id: str, index: int, body: DuoScreenAnswerRequest, judge: JudgeDep
) -> DuoScreenAnswerOut:
    duo = service.store.get(session_id)
    r = await service.answer(duo, index, body.player, body.transcript, body.retry, judge)
    return DuoScreenAnswerOut(
        action=r.action,
        softbot_reply=r.softbot_reply,
        safety_flag=r.safety_flag,
        both_answered=r.both_answered,
        similarity=r.similarity,
    )


@router.get("/{session_id}/result", response_model=DuoScreenResultOut, responses=_ERRORS)
async def result(session_id: str) -> DuoScreenResultOut:
    duo = service.store.get(session_id)
    r = service.compute_result(duo)
    return DuoScreenResultOut(
        mode=duo.mode,
        affinity=r.affinity,
        details=[
            DuoScreenDetailOut(
                index=d.index,
                prompt=d.prompt,
                topic=d.topic,
                similarity=d.similarity,
                common=d.common,
                comment=d.comment,
            )
            for d in r.details
        ],
        common=[DuoScreenCommonOut(topic=c.topic, label=c.label) for c in r.common],
        differences=r.differences,
        suggestion=r.suggestion,
        softbot_message=r.softbot_message,
    )
