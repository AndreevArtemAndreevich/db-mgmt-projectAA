from fastapi import APIRouter

from app.api.health.schemas import HealthResponse
from app.api.health.service import get_health_status

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def healthcheck() -> HealthResponse:
    return get_health_status()
