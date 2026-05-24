from datetime import datetime

from pydantic import BaseModel


class LoginRequest(BaseModel):
    username: str
    password: str


class AuthenticatedUser(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime


class FullUser(AuthenticatedUser):
    id: int
    username: str
    password: str
    email: str
    created_at: datetime


class LoginResponse(BaseModel):
    username: str


class MeResponse(BaseModel):
    user: AuthenticatedUser
