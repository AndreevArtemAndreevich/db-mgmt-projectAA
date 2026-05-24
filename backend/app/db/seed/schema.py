"""Apply database schema.

Usage: uv run seed-schema
"""

from pathlib import Path

from app.db.connection import get_connection

SCHEMA_FILE = Path(__file__).parent / "schema.sql"


def main():
    conn = get_connection()
    cursor = conn.cursor()
    sql = SCHEMA_FILE.read_text()
    for statement in sql.split(";"):
        statement = statement.strip()
        if statement:
            cursor.execute(statement)
    conn.commit()
    cursor.close()
    conn.close()
    print("Schema applied.")


if __name__ == "__main__":
    main()
