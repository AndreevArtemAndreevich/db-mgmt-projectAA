import os
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.api.auth.client import Client
from app.api.auth.schemas import (
    AuthenticatedUser,
    LoginRequest,
    LoginResponse,
    MeResponse,
)
from app.lib.auth import SESSION_COOKIE_NAME, require_session_token, require_user

router = APIRouter(tags=["auth"])

COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, response: Response) -> LoginResponse:
    with Client() as client:
        client.delete_expired_sessions()
        user = client.get_user_by_username(payload.username)

        if user is None:
            raise_invalid_credentials()

        stored_password = str(user["password"])
        valid_password = secrets.compare_digest(payload.password, stored_password)

        if not valid_password:
            raise_invalid_credentials()

        token = secrets.token_urlsafe(32)
        expires_at = datetime.now() + timedelta(seconds=COOKIE_MAX_AGE_SECONDS)
        client.create_session(user["id"], token, expires_at)

        response.set_cookie(
            key=SESSION_COOKIE_NAME,
            value=token,
            max_age=COOKIE_MAX_AGE_SECONDS,
            httponly=True,
            samesite="lax",
            secure=COOKIE_SECURE,
            path="/",
        )

        return LoginResponse(username=user["username"])


@router.get("/me", response_model=MeResponse)
def me(user: AuthenticatedUser = Depends(require_user)) -> MeResponse:
    return MeResponse(user=user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    _user: AuthenticatedUser = Depends(require_user),
    token: str = Depends(require_session_token),
) -> Response:
    with Client() as client:
        client.delete_session(token)

    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return response


def raise_invalid_credentials() -> None:
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid username or password",
    )
