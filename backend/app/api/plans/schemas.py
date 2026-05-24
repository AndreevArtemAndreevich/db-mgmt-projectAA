from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class PhaseType(str, Enum):
    WARMUP = "warmup"
    WORK = "work"
    REST = "rest"
    COOLDOWN = "cooldown"
    MOBILITY = "mobility"
    STRETCH = "stretch"


class Plan(BaseModel):
    id: int
    user_id: int
    title: str
    description: str | None = None
    difficulty: int
    is_endless: bool
    created_at: datetime


class PlannedInterval(BaseModel):
    id: int
    plan_id: int
    name: str
    phase_type: PhaseType
    description: str | None = None
    order: int
    duration: int
    created_at: datetime


class GetPlansResponse(BaseModel):
    plans: list[Plan]


class GetPlanDetailResponse(BaseModel):
    plan: Plan
    intervals: list[PlannedInterval]
