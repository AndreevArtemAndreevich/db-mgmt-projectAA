# DB Mgmt Project

Full-stack project scaffold for the database management course.

- FastAPI backend managed with `uv`
- React frontend with TypeScript
- MySQL database

## Prerequisites

- Python 3.13+
- `uv`
- Node.js + `pnpm`
- A running MySQL server with a database called `db_mgmt_project`

Create the database before starting either app:

```sql
CREATE DATABASE db_mgmt_project;
```

## Run The Backend

```bash
cd backend
cp .env.example .env   # edit DB credentials as needed
uv run fastapi dev
```

- API docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/health`

## Run The Frontend

```bash
cd frontend
cp .env.example .env   # set VITE_API_URL if the backend is not on localhost:8000
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000`.

### API Client Generation

The frontend uses `@hey-api/openapi-ts` to generate a typed API client from the backend's OpenAPI schema. The Vite plugin (`@hey-api/vite-plugin`) regenerates the client into `src/api-client/` automatically on each dev server start. The backend must be running for this to work.

# Database

Current implemented schema:

- `users`/`auth_sessions` handle authentication.
- `plans`/`planned_intervals` are reusable workout definitions.
- `workouts`/`workout_intervals` are started workout sessions and recorded interval progress.

Open GitHub issue alignment:

- #1 Teams adds `teams` and `team_memberships`.
- #2 Leaderboards are derived from completed workouts, scoped by plans or current team memberships.
- #3 Workout plan creation reuses `plans`/`planned_intervals`; plan lock state is derived from existing workouts.
- #4 User overview is derived from `users`, `workouts`, and `workout_intervals`; no separate table is required.
- #5 Planned workout execution reuses `workouts`/`workout_intervals` and adds explicit active/completed/abandoned state.

```mermaid
erDiagram
    USERS {
        int id PK
        string username UK
        string email UK
        string password
        datetime created_at
    }

    AUTH_SESSIONS {
        string token PK
        int user_id FK
        datetime created_at
        datetime expires_at
    }

    PLANS {
        int id PK
        int user_id FK
        string title
        string description
        int difficulty
        bool is_endless
        datetime created_at
    }

    PLANNED_INTERVALS {
        int id PK
        int plan_id FK
        string name
        string phase_type
        string description
        int order
        int duration
        datetime created_at
    }

    WORKOUTS {
        int id PK
        int user_id FK
        int plan_id FK
        datetime started_at
        datetime completed_at
        string status "planned #5: active/completed/abandoned"
        datetime abandoned_at "planned #5"
        datetime created_at
    }

    WORKOUT_INTERVALS {
        int id PK
        int workout_id FK
        int planned_interval_id FK
        datetime started_at
        datetime completed_at
        datetime created_at
    }

    TEAMS {
        int id PK
        string name
        string description
        int created_by_user_id FK
        datetime created_at
        datetime updated_at
    }

    TEAM_MEMBERSHIPS {
        int id PK
        int team_id FK
        int user_id FK
        datetime created_at
        datetime updated_at
    }

    LEADERBOARD_ENTRY_VIEW {
        int rank
        int user_id FK
        int plan_id FK
        int team_id FK
        string leaderboard_type
        string metric
        string window
        datetime window_start
        datetime window_end
        decimal score
        string score_unit
    }

    USER_OVERVIEW_VIEW {
        int user_id FK
        int completed_workout_count
        int total_training_seconds
        int current_streak_days
        int active_workout_id FK
    }

    USERS ||--o{ AUTH_SESSIONS : has
    USERS ||--o{ PLANS : owns
    PLANS ||--o{ PLANNED_INTERVALS : contains

    USERS ||--o{ WORKOUTS : performs
    PLANS ||--o{ WORKOUTS : is_started_as
    WORKOUTS ||--o{ WORKOUT_INTERVALS : records
    PLANNED_INTERVALS ||--o{ WORKOUT_INTERVALS : is_executed_as

    USERS ||--o{ TEAMS : creates
    USERS ||--o{ TEAM_MEMBERSHIPS : joins
    TEAMS ||--o{ TEAM_MEMBERSHIPS : has_members

    USERS ||--o{ LEADERBOARD_ENTRY_VIEW : is_ranked_as
    PLANS ||--o{ LEADERBOARD_ENTRY_VIEW : ranks_plan_activity
    TEAMS ||--o{ LEADERBOARD_ENTRY_VIEW : ranks_team_activity

    USERS ||--|| USER_OVERVIEW_VIEW : has_overview
    WORKOUTS }o--o{ USER_OVERVIEW_VIEW : aggregates

```
## Database Seeding
The database gets seeded via the scripts in `/backend/pyproject.toml`
navigate to the `/backend` dir, there you can use `uv run seed-schema` and `uv run seed-data` to fill in the db with our schema and some basic data.
this basically just runs `/backend/app/db/seed/schema.py` and `/backend/app/db/seed/data.py`.
the schema is in `/backend/app/db/seed/schema.sql` data is safed in the json next to it.

## Database Client

`backend/app/db/client.py` provides a `BaseClient` class that wraps a MySQL connection and cursor. It is used as a context manager — it commits on success and rolls back on error, then closes the connection.

It exposes three protected helpers:

- `_fetch_one(sql, params)` — returns a single row as a dict, or `None`
- `_fetch_many(sql, params)` — returns a list of row dicts
- `_execute(sql, params)` — runs a write query and returns `rowcount` / `lastrowid`

Each API domain creates its own client by subclassing `BaseClient`. For example, `backend/app/api/users/client.py`:

```python
from app.db.client import BaseClient

class Client(BaseClient):
    def getUsers(self):
        return self._fetch_many("SELECT * FROM users;")
```

Usage in a route:

```python
with Client() as db:
    users = db.getUsers()
```

## Notes

- Database settings are read from `backend/.env`
- The DB connection helper is in `backend/app/db/connection.py`
