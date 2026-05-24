from __future__ import annotations

from datetime import datetime

from app.api.auth.schemas import AuthenticatedUser, FullUser
from app.db.client import BaseClient


class Client(BaseClient):
    def get_user_by_username(self, username: str) -> dict[str, FullUser] | None:
        return self._fetch_one(
            """
            SELECT id, username, email, password, created_at
            FROM users
            WHERE username = %s;
            """,
            (username,),
        )

    def create_session(
        self, user_id: int, token: str, expires_at: datetime | None
    ) -> None:
        self._execute(
            """
            INSERT INTO auth_sessions (token, user_id, expires_at)
            VALUES (%s, %s, %s);
            """,
            (token, user_id, expires_at),
        )

    def get_user_by_session_token(
        self, token: str
    ) -> dict[str, AuthenticatedUser] | None:
        return self._fetch_one(
            """
            SELECT u.id, u.username, u.email, u.created_at
            FROM auth_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = %s
              AND (s.expires_at IS NULL OR s.expires_at > NOW());
            """,
            (token,),
        )

    def delete_session(self, token: str) -> None:
        self._execute(
            """
            DELETE FROM auth_sessions
            WHERE token = %s;
            """,
            (token,),
        )

    def delete_expired_sessions(self) -> None:
        self._execute(
            """
            DELETE FROM auth_sessions
            WHERE expires_at IS NOT NULL
              AND expires_at <= NOW();
            """
        )
