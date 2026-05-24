from fastapi import APIRouter

from app.api.auth.router import router as auth_router
from app.api.health.router import router as health_router
from app.api.plans.router import router as plans_router
from app.api.users.router import router as users_router
from app.api.workouts.router import router as workouts_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(plans_router)
api_router.include_router(workouts_router)
api_router.include_router(users_router)
