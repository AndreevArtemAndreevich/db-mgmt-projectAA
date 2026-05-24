from fastapi import APIRouter, Depends

from app.api.auth.schemas import AuthenticatedUser
from app.api.users.client import Client, calculate_streak
from app.api.users.schemas import (
    ActiveWorkout,
    MonthlyActivity,
    OverviewActivity,
    OverviewProfile,
    RecentWorkout,
    UserOverviewResponse,
    WeeklyActivity,
    WorkoutTotals,
)
from app.lib.auth import require_user

router = APIRouter(tags=["users"])


@router.get("/users/me/overview", response_model=UserOverviewResponse)
def get_overview(user: AuthenticatedUser = Depends(require_user)) -> UserOverviewResponse:
    with Client() as client:
        totals_row = client.get_completed_totals(user.id)
        completed_dates = client.get_completed_dates(user.id)
        weekly_rows = client.get_weekly_activity(user.id)
        monthly_rows = client.get_monthly_activity(user.id)
        recent_rows = client.get_recent_workouts(user.id)
        active_row = client.get_active_workout(user.id)
        active_count = client.get_active_workout_count(user.id)

    streak = calculate_streak(completed_dates)

    profile = OverviewProfile(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=user.created_at,
    )

    totals = WorkoutTotals(
        completed_workouts=int(totals_row["completed_workouts"]),
        total_training_seconds=int(totals_row["total_training_seconds"]),
        current_streak_days=streak,
    )

    activity = OverviewActivity(
        weekly=[
            WeeklyActivity(
                week_start=row["week_start"],
                completed_workouts=int(row["completed_workouts"]),
                total_training_seconds=int(row["total_training_seconds"]),
            )
            for row in weekly_rows
            if row
        ],
        monthly=[
            MonthlyActivity(
                year=int(row["year"]),
                month=int(row["month"]),
                completed_workouts=int(row["completed_workouts"]),
                total_training_seconds=int(row["total_training_seconds"]),
            )
            for row in monthly_rows
            if row
        ],
    )

    recent_workouts = [
        RecentWorkout(
            id=int(row["id"]),
            plan_id=int(row["plan_id"]),
            plan_title=str(row["plan_title"]),
            status=str(row["status"]),
            started_at=row["started_at"],
            completed_at=row.get("completed_at"),
            actual_duration_seconds=int(row["actual_duration_seconds"]),
        )
        for row in recent_rows
        if row
    ]

    active_workout = (
        ActiveWorkout(
            id=int(active_row["id"]),
            plan_id=int(active_row["plan_id"]),
            plan_title=str(active_row["plan_title"]),
            started_at=active_row["started_at"],
        )
        if active_row
        else None
    )

    return UserOverviewResponse(
        profile=profile,
        totals=totals,
        activity=activity,
        recent_workouts=recent_workouts,
        active_workout=active_workout,
        active_workout_count=active_count,
    )
