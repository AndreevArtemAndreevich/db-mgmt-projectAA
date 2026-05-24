from __future__ import annotations

from typing import Any, Self

from mysql.connector.connection import MySQLConnection
from mysql.connector.cursor import MySQLCursorDict

from app.db.connection import get_connection


class BaseClient:
    def __init__(self) -> None:
        self.conn: MySQLConnection = get_connection()
        self.cursor: MySQLCursorDict = self.conn.cursor(dictionary=True)

    def __enter__(self) -> Self:
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: object,
    ) -> None:
        if exc_type is not None:
            self.conn.rollback()
        else:
            self.conn.commit()
        self.cursor.close()
        self.conn.close()

    def _fetch_one(
        self, sql: str, params: tuple[Any, ...] = ()
    ) -> dict[str, Any] | None:
        self.cursor.execute(sql, params)
        return self.cursor.fetchone()

    def _fetch_many(
        self, sql: str, params: tuple[Any, ...] = ()
    ) -> list[dict[str, Any] | None]:
        self.cursor.execute(sql, params)
        return self.cursor.fetchall()

    def _execute(self, sql: str, params: tuple[Any, ...] = ()) -> dict[str, int | None]:
        self.cursor.execute(sql, params)
        return {
            "rowcount": self.cursor.rowcount,
            "lastrowid": self.cursor.lastrowid,
        }
