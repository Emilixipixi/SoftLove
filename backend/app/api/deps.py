"""Dependencias compartidas de las rutas."""

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.models import Event, Participant
from app.services.attempts.service import get_participant

SessionDep = Annotated[AsyncSession, Depends(get_session)]


@dataclass
class ParticipantContext:
    participant: Participant
    event: Event


async def participant_context(
    session: SessionDep,
    x_participant_token: Annotated[str, Header()] = "",
) -> ParticipantContext:
    participant, event = await get_participant(session, x_participant_token)
    return ParticipantContext(participant=participant, event=event)


ParticipantDep = Annotated[ParticipantContext, Depends(participant_context)]
