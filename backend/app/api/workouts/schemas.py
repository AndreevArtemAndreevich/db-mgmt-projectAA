from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, BaseModel


class Workout(BaseModel):
    id: int
    # user_id: int
    # plan_id: int
    started_at: datetime
    completed_at: datetime | None = None
    created_at: datetime


# p.title, p.difficulty, p.is_endless, w.started_at, w.completed_at


class WorkoutWithPlan(Workout):
    title: str
    difficulty: int
    description: str | None = None
    is_endless: bool
    intervalCount: int
    totalDuration: Optional[float] = None


class GetWorkoutResponse(BaseModel):
    workouts: list[WorkoutWithPlan]


class WorkoutInterval(BaseModel):
    id: int
    workout_id: int
    planned_interval_id: int
    started_at: datetime
    completed_at: datetime | None = None
    created_at: datetime
    name: str
    phase_type: str
    planned_duration: int
    pause: int | None = None


class WorkoutDetails(BaseModel):
    details: WorkoutWithPlan
    intervals: list[WorkoutInterval]


class GetWorkoutDetailResponse(BaseModel):
    workoutDetail: WorkoutDetails


class StartEndlessWorkoutRequest(BaseModel):
    work_seconds: int = Field(gt=0)
    rest_seconds: int = Field(gt=0)


class StartEndlessWorkoutResponse(BaseModel):
    workout_id: int
    plan_id: int
    workout_interval_id: int


class TransitionWorkoutResponse(BaseModel):
    workout_interval_id: int


class FinishWorkoutResponse(BaseModel):
    completed_at: datetime
