from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from mysql.connector.pooling import MySQLConnectionPool

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


@lru_cache
def get_db_config() -> dict[str, str | int]:
    return {
        "host": os.getenv("MYSQL_HOST", "localhost"),
        "port": int(os.getenv("MYSQL_PORT", "3306")),
        "user": os.getenv("MYSQL_USER", "root"),
        "password": os.getenv("MYSQL_PASSWORD", "password"),
        "database": os.getenv("MYSQL_DATABASE", "db_mgmt_project"),
    }


_pool = MySQLConnectionPool(pool_name="db_mgmt", pool_size=5, **get_db_config())


def get_connection():
    return _pool.get_connection()
