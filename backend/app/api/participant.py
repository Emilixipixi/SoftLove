"""Rutas del participante. Requieren la cabecera X-Participant-Token."""

import uuid

from fastapi import APIRouter, Response
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import ParticipantDep, SessionDep
from app.models import Question
from app.schemas.public import (
    ActivityOut,
    AnswerRequest,
    AttemptOut,
    ErrorResponse,
    GroupStatsOut,
    OptionOut,
    OptionShareOut,
    ParticipantStatusOut,
    ProfileOut,
    QuestionOut,
    QuestionStatsOut,
    TraitOut,
)
from app.services.attempts import service as attempts
from app.services.live.updates import notify_attempt_completed
from app.services.profile.catalog import Profile
from app.services.stats.service import effective_threshold, participant_count, question_stats

router = APIRouter(prefix="/api/v1/participant", tags=["participant"])

_ERRORS: dict[int | str, dict[str, object]] = {
    401: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    410: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
}


def _profile_out(profile: Profile) -> ProfileOut:
    return ProfileOut(
        key=profile.key,
        title=profile.title,
        traits=[TraitOut(key=t.key, label=t.label, percent=t.percent) for t in profile.traits],
    )


@router.get("/status", response_model=ParticipantStatusOut, responses=_ERRORS)
async def read_status(ctx: ParticipantDep, session: SessionDep) -> ParticipantStatusOut:
    status = await attempts.participant_status(session, ctx.participant, ctx.event)
    return ParticipantStatusOut(**status.__dict__)


@router.get("/activity", response_model=ActivityOut, responses=_ERRORS)
async def read_activity(ctx: ParticipantDep, session: SessionDep) -> ActivityOut:
    questions = await session.scalars(
        select(Question)
        .options(selectinload(Question.options))
        .where(Question.activity_id == ctx.event.activity_id)
        .order_by(Question.position)
    )
    return ActivityOut(
        voice_ai_enabled=ctx.event.voice_ai_enabled,
        questions=[
            QuestionOut(
                id=q.id,
                position=q.position,
                category=q.category,
                softbot_prompt=q.softbot_prompt,
                options=[OptionOut(id=o.id, label=o.label, icon=o.icon) for o in q.options],
            )
            for q in questions
        ],
    )


@router.post("/attempts", response_model=AttemptOut, status_code=201, responses=_ERRORS)
async def create_attempt(ctx: ParticipantDep, session: SessionDep) -> AttemptOut:
    attempt = await attempts.start_attempt(session, ctx.participant, ctx.event)
    return AttemptOut(id=attempt.id, started_at=attempt.started_at)


@router.put("/attempts/{attempt_id}/responses/{question_id}", status_code=204, responses=_ERRORS)
async def answer_question(
    attempt_id: uuid.UUID,
    question_id: uuid.UUID,
    body: AnswerRequest,
    ctx: ParticipantDep,
    session: SessionDep,
) -> Response:
    await attempts.save_response(
        session, ctx.participant, ctx.event, attempt_id, question_id, body.option_id
    )
    return Response(status_code=204)


@router.post("/attempts/{attempt_id}/complete", response_model=ProfileOut, responses=_ERRORS)
async def complete_attempt(
    attempt_id: uuid.UUID, ctx: ParticipantDep, session: SessionDep
) -> ProfileOut:
    profile = await attempts.complete_attempt(session, ctx.participant, ctx.event, attempt_id)
    await notify_attempt_completed(ctx.event.id)
    return _profile_out(profile)


@router.get("/result", response_model=ProfileOut, responses=_ERRORS)
async def read_result(ctx: ParticipantDep, session: SessionDep) -> ProfileOut:
    return _profile_out(await attempts.latest_profile(session, ctx.participant))


@router.get("/group-stats", response_model=GroupStatsOut, responses=_ERRORS)
async def read_group_stats(ctx: ParticipantDep, session: SessionDep) -> GroupStatsOut:
    stats = await question_stats(session, ctx.event)
    return GroupStatsOut(
        demo_mode=ctx.event.demo_mode,
        threshold=effective_threshold(ctx.event),
        participants=await participant_count(session, ctx.event),
        questions=[
            QuestionStatsOut(
                question_id=s.question_id,
                position=s.position,
                label=s.label,
                ready=s.ready,
                needed=s.needed,
                total=s.total,
                options=[
                    OptionShareOut(
                        option_id=o.option_id, label=o.label, icon=o.icon, percent=o.percent
                    )
                    for o in s.options
                ],
            )
            for s in stats
        ],
    )
