"""Importa todos los modelos para que Alembic y create_all los registren."""

from app.models.activity import Activity, Option, Question
from app.models.base import Base
from app.models.duo import DuoSession
from app.models.event import Event
from app.models.participation import Participant, ParticipationAttempt, Response
from app.models.results import EventResult
from app.models.school import Administrator, School

__all__ = [
    "Activity",
    "Administrator",
    "Base",
    "DuoSession",
    "Event",
    "EventResult",
    "Option",
    "Participant",
    "ParticipationAttempt",
    "Question",
    "Response",
    "School",
]
