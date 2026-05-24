"""Insert seed data into the database.

Usage: uv run seed-data
"""

import json
import re
from pathlib import Path
from typing import Any

from app.db.connection import get_connection

SEED_DATA_PATH = Path(__file__).parent / "data.json"
IDENTIFIER_PATTERN = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def load_seed_data() -> dict[str, list[dict[str, Any]]]:
    with open(SEED_DATA_PATH) as f:
        return json.load(f)


def validate_identifier(identifier: str) -> str:
    if not IDENTIFIER_PATTERN.fullmatch(identifier):
        raise ValueError(f"Invalid SQL identifier: {identifier}")
    return f"`{identifier}`"


def build_insert_query(table_name: str, row: dict[str, Any]) -> str:
    table = validate_identifier(table_name)
    columns = [validate_identifier(column) for column in row]
    placeholders = ", ".join(["%s"] * len(columns))
    column_names = ", ".join(columns)
    updates = ", ".join(
        f"{column} = VALUES({column})"
        for column in columns
    )

    return f"""
        INSERT INTO {table} ({column_names})
        VALUES ({placeholders})
        ON DUPLICATE KEY UPDATE
            {updates}
    """


def seed_table(cursor, table_name: str, rows: list[dict[str, Any]]) -> None:
    if not rows:
        return

    columns = list(rows[0])
    for row in rows:
        if list(row) != columns:
            raise ValueError(
                f"All rows for table '{table_name}' must use the same columns in the same order."
            )

    query = build_insert_query(table_name, rows[0])
    values = [tuple(row[column] for column in columns) for row in rows]
    cursor.executemany(query, values)


def main():
    conn = get_connection()
    cursor = conn.cursor()

    seed_data = load_seed_data()

    for table_name, rows in seed_data.items():
        seed_table(cursor, table_name, rows)

    conn.commit()
    cursor.close()
    conn.close()
    print("Seed data inserted.")


if __name__ == "__main__":
    main()
