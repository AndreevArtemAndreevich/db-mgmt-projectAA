from fastapi import APIRouter, Depends, HTTPException

from app.api.auth.schemas import AuthenticatedUser
from app.api.plans.client import Client
from app.api.plans.schemas import (
    GetPlanDetailResponse,
    GetPlansResponse,
)
from app.lib.auth import require_user

router = APIRouter(tags=["plans"])


@router.get("/plans", response_model=GetPlansResponse)
def list(user: AuthenticatedUser = Depends(require_user)) -> GetPlansResponse:
    with Client() as client:
        return GetPlansResponse(plans=client.getPlans(user.id))


@router.get("/plans/{plan_id}", response_model=GetPlanDetailResponse)
def get(
    plan_id: int, user: AuthenticatedUser = Depends(require_user)
) -> GetPlanDetailResponse:
    with Client() as client:
        plan = client.getPlan(plan_id, user.id)
        if plan is None:
            raise HTTPException(status_code=404, detail="Plan not found")
        intervals = client.getPlannedIntervals(plan_id)
        return GetPlanDetailResponse(plan=plan, intervals=intervals)
