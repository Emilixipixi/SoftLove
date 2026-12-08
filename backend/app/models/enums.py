"""Enumeraciones del dominio."""

from enum import StrEnum


class EventStatus(StrEnum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    FINISHED = "finished"


class LiveScreen(StrEnum):
    WELCOME = "welcome"
    PARTICIPATION = "participation"
    QUESTION_RESULTS = "question_results"
    SUMMARY = "summary"


class QuestionCategory(StrEnum):
    MUSIC = "music"
    MOVIES_SERIES = "movies_series"
    ACTIVITIES = "activities"
    HOBBIES = "hobbies"
    PERSONALITY = "personality"
    ENTERTAINMENT = "entertainment"
    GENERAL = "general"


class AttemptStatus(StrEnum):
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class DuoStatus(StrEnum):
    WAITING = "waiting"
    PENDING_CONFIRMATION = "pending_confirmation"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    EXPIRED = "expired"
