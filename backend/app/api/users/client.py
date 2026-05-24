from datetime import date, timedelta

from app.db.client import BaseClient


class Client(BaseClient):
    def get_completed_totals(self, user_id: int) -> dict:
        row = self._fetch_one(
            """SELECT
                   COUNT(DISTINCT w.id) AS completed_workouts,
                   COALESCE(SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)), 0) AS total_training_seconds
               FROM workouts w
               LEFT JOIN workout_intervals wi
                   ON wi.workout_id = w.id AND wi.completed_at IS NOT NULL
               WHERE w.user_id = %s AND w.completed_at IS NOT NULL;""",
            (user_id,),
        )
        return row or {"completed_workouts": 0, "total_training_seconds": 0}

    def get_completed_dates(self, user_id: int) -> list[date]:
        rows = self._fetch_many(
            """SELECT DISTINCT DATE(completed_at) AS completed_date
               FROM workouts
               WHERE user_id = %s AND completed_at IS NOT NULL
               ORDER BY completed_date DESC
               LIMIT 400;""",
            (user_id,),
        )
        return [row["completed_date"] for row in rows if row]

    def get_weekly_activity(self, user_id: int) -> list[dict]:
        return self._fetch_many(
            """SELECT
                   DATE(DATE_SUB(w.completed_at, INTERVAL WEEKDAY(w.completed_at) DAY)) AS week_start,
                   COUNT(DISTINCT w.id) AS completed_workouts,
                   COALESCE(SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)), 0) AS total_training_seconds
               FROM workouts w
               LEFT JOIN workout_intervals wi
                   ON wi.workout_id = w.id AND wi.completed_at IS NOT NULL
               WHERE w.user_id = %s
                   AND w.completed_at IS NOT NULL
                   AND w.completed_at >= DATE_SUB(NOW(), INTERVAL 12 WEEK)
               GROUP BY week_start
               ORDER BY week_start DESC;""",
            (user_id,),
        )

    def get_monthly_activity(self, user_id: int) -> list[dict]:
        return self._fetch_many(
            """SELECT
                   YEAR(w.completed_at) AS year,
                   MONTH(w.completed_at) AS month,
                   COUNT(DISTINCT w.id) AS completed_workouts,
                   COALESCE(SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)), 0) AS total_training_seconds
               FROM workouts w
               LEFT JOIN workout_intervals wi
                   ON wi.workout_id = w.id AND wi.completed_at IS NOT NULL
               WHERE w.user_id = %s
                   AND w.completed_at IS NOT NULL
                   AND w.completed_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
               GROUP BY year, month
               ORDER BY year DESC, month DESC;""",
            (user_id,),
        )

    def get_recent_workouts(self, user_id: int, limit: int = 10) -> list[dict]:
        return self._fetch_many(
            """SELECT
                   w.id,
                   w.plan_id,
                   p.title AS plan_title,
                   w.started_at,
                   w.completed_at,
                   CASE WHEN w.completed_at IS NOT NULL THEN 'completed' ELSE 'active' END AS status,
                   COALESCE(SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)), 0) AS actual_duration_seconds
               FROM workouts w
               JOIN plans p ON p.id = w.plan_id
               LEFT JOIN workout_intervals wi
                   ON wi.workout_id = w.id AND wi.completed_at IS NOT NULL
               WHERE w.user_id = %s
               GROUP BY w.id, p.title
               ORDER BY w.started_at DESC
               LIMIT %s;""",
            (user_id, limit),
        )

    def get_active_workout(self, user_id: int) -> dict | None:
        return self._fetch_one(
            """SELECT w.id, w.plan_id, p.title AS plan_title, w.started_at
               FROM workouts w
               JOIN plans p ON p.id = w.plan_id
               WHERE w.user_id = %s AND w.completed_at IS NULL
               ORDER BY w.started_at DESC
               LIMIT 1;""",
            (user_id,),
        )

    def get_active_workout_count(self, user_id: int) -> int:
        row = self._fetch_one(
            """SELECT COUNT(*) AS cnt FROM workouts WHERE user_id = %s AND completed_at IS NULL;""",
            (user_id,),
        )
        return int(row["cnt"]) if row else 0


def calculate_streak(completed_dates: list[date]) -> int:
    if not completed_dates:
        return 0

    today = date.today()
    dates_set = set(completed_dates)

    # Allow streak if user worked out today or yesterday (streak still alive)
    check = today if today in dates_set else today - timedelta(days=1)

    if check not in dates_set:
        return 0

    streak = 0
    while check in dates_set:
        streak += 1
        check -= timedelta(days=1)

    return streak
