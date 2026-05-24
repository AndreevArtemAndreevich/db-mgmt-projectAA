from fastapi import Depends, HTTPException, Request, status

from app.api.auth.client import Client
from app.api.auth.schemas import AuthenticatedUser

SESSION_COOKIE_NAME = "session"


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or missing session",
    )


def require_session_token(request: Request) -> str:
    token = request.cookies.get(SESSION_COOKIE_NAME)

    if not token:
        raise _unauthorized()

    return token


def require_user(token: str = Depends(require_session_token)) -> AuthenticatedUser:
    with Client() as client:
        user = client.get_user_by_session_token(token)

    if user is None:
        raise _unauthorized()

    return AuthenticatedUser(**user)
