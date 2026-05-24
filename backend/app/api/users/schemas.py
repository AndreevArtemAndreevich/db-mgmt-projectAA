from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel


class OverviewProfile(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime


class WorkoutTotals(BaseModel):
    completed_workouts: int
    total_training_seconds: int
    current_streak_days: int


class WeeklyActivity(BaseModel):
    week_start: date
    completed_workouts: int
    total_training_seconds: int


class MonthlyActivity(BaseModel):
    year: int
    month: int
    completed_workouts: int
    total_training_seconds: int


class OverviewActivity(BaseModel):
    weekly: list[WeeklyActivity]
    monthly: list[MonthlyActivity]


class RecentWorkout(BaseModel):
    id: int
    plan_id: int
    plan_title: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    actual_duration_seconds: int


class ActiveWorkout(BaseModel):
    id: int
    plan_id: int
    plan_title: str
    started_at: datetime


class UserOverviewResponse(BaseModel):
    profile: OverviewProfile
    totals: WorkoutTotals
    activity: OverviewActivity
    recent_workouts: list[RecentWorkout]
    active_workout: Optional[ActiveWorkout] = None
    active_workout_count: int
