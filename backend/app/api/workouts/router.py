from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.api.auth.schemas import AuthenticatedUser
from app.api.workouts.client import Client
from app.api.workouts.schemas import (
    FinishWorkoutResponse,
    GetWorkoutDetailResponse,
    GetWorkoutResponse,
    StartEndlessWorkoutRequest,
    StartEndlessWorkoutResponse,
    TransitionWorkoutResponse,
)
from app.lib.auth import require_user

router = APIRouter(tags=["workouts"])


@router.get("/workouts", response_model=GetWorkoutResponse)
def list(user: AuthenticatedUser = Depends(require_user)) -> GetWorkoutResponse:
    with Client() as client:
        workouts = client.getWorkouts(user.id)

        return GetWorkoutResponse(workouts=workouts)


@router.get("/workouts/{workout_id}", response_model=GetWorkoutDetailResponse)
def detail(
    workout_id: int, user: AuthenticatedUser = Depends(require_user)
) -> GetWorkoutDetailResponse:
    with Client() as client:
        details, intervals = client.getWorkoutDetail(user.id, workout_id)
        if details is None:
            raise HTTPException(status_code=404, detail="Workout not found")

        return GetWorkoutDetailResponse(
            workoutDetail={"details": details, "intervals": intervals}
        )


@router.post("/workouts/endless", response_model=StartEndlessWorkoutResponse)
def start_endless_workout(
    body: StartEndlessWorkoutRequest,
    user: AuthenticatedUser = Depends(require_user),
) -> StartEndlessWorkoutResponse:
    with Client() as client:
        plan_id, work_id = client.getOrCreateEndlessPlan(
            user.id, body.work_seconds, body.rest_seconds
        )
        workout_id = client.createWorkout(user.id, plan_id)
        workout_interval_id = client.openWorkoutInterval(workout_id, work_id)
        if workout_interval_id is None:
            raise HTTPException(
                status_code=500, detail="Unable to open workout interval"
            )

        return StartEndlessWorkoutResponse(
            workout_id=workout_id,
            plan_id=plan_id,
            workout_interval_id=workout_interval_id,
        )


@router.post(
    "/workouts/{workout_id}/transition",
    response_model=TransitionWorkoutResponse,
)
def transition_workout(
    workout_id: int,
    user: AuthenticatedUser = Depends(require_user),
) -> TransitionWorkoutResponse:
    with Client() as client:
        workout = client.getWorkout(workout_id, user.id)
        if workout is None:
            raise HTTPException(status_code=404, detail="Workout not found")
        if workout["completed_at"] is not None:
            raise HTTPException(status_code=409, detail="Workout already completed")
        next_planned_id = client.getNextPlannedIntervalId(
            workout_id, int(workout["plan_id"])
        )
        if next_planned_id is None:
            raise HTTPException(
                status_code=409, detail="No open interval to transition from"
            )
        next_id = client.openWorkoutInterval(workout_id, next_planned_id)
        if next_id is None:
            raise HTTPException(status_code=409, detail="Unable to open next interval")
        client.closeOpenWorkoutIntervals(workout_id)
        return TransitionWorkoutResponse(workout_interval_id=next_id)


@router.post(
    "/workouts/{workout_id}/finish",
    response_model=FinishWorkoutResponse,
)
def finish_workout(
    workout_id: int,
    user: AuthenticatedUser = Depends(require_user),
) -> FinishWorkoutResponse:
    with Client() as client:
        if client.getWorkout(workout_id, user.id) is None:
            raise HTTPException(status_code=404, detail="Workout not found")
        client.closeOpenWorkoutIntervals(workout_id)
        client.completeWorkout(workout_id, user.id)
        return FinishWorkoutResponse(completed_at=datetime.now(timezone.utc))
