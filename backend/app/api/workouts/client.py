from typing import Any

from app.db.client import BaseClient


class Client(BaseClient):
    def getWorkouts(self, user_id: int):
        return self._fetch_many(
            """SELECT p.title, p.difficulty, p.is_endless, p.description, w.id, w.created_at, w.started_at, w.completed_at, COUNT(wi.id) as intervalCount, SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)) as totalDuration
               FROM workout_intervals wi
               JOIN workouts w ON w.id=wi.workout_id
               JOIN plans p on p.id=w.plan_id
               WHERE w.user_id = %s
               GROUP BY w.id;""",
            (user_id,),
        )

    def getWorkoutDetail(self, user_id: int, workout_id: int):
        details = self._fetch_one(
            """
            SELECT p.title, p.difficulty, p.is_endless, p.description, w.id, w.created_at, w.started_at, w.completed_at, COUNT(wi.id) as intervalCount, SUM(TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at)) as totalDuration
                           FROM workout_intervals wi
                           JOIN workouts w ON w.id=wi.workout_id
                           JOIN plans p on p.id=w.plan_id
                           WHERE w.user_id = %s AND w.id = %s
                           GROUP BY w.id LIMIT 1;""",
            (
                user_id,
                workout_id,
            ),
        )
        intervals = self._fetch_many(
            """SELECT wi.id, wi.workout_id, wi.planned_interval_id, wi.started_at, wi.completed_at,       wi.created_at,
                      pi.name, pi.phase_type, pi.duration AS planned_duration,
                      CASE WHEN wi.completed_at IS NOT NULL
                           THEN GREATEST(0, TIMESTAMPDIFF(SECOND, wi.started_at, wi.completed_at) - pi.duration)
                      END AS pause
               FROM workout_intervals wi
               JOIN planned_intervals pi ON pi.id = wi.planned_interval_id
               WHERE wi.workout_id = %s
               ORDER BY wi.started_at;""",
            (workout_id,),
        )
        return details, intervals

    def getOrCreateEndlessPlan(
        self, user_id: int, work_seconds: int, rest_seconds: int
    ) -> tuple[int, int]:
        plan = self._fetch_one(
            """SELECT p.id AS plan_id, work.id AS work_id
               FROM plans p
               JOIN planned_intervals work
                 ON work.plan_id = p.id AND work.phase_type = 'work'
                AND work.duration = %s
               JOIN planned_intervals rest
                 ON rest.plan_id = p.id AND rest.phase_type = 'rest'
                AND rest.duration = %s
               WHERE p.user_id = %s AND p.is_endless = TRUE
               LIMIT 1
               FOR UPDATE;""",
            (work_seconds, rest_seconds, user_id),
        )
        if plan is not None:
            return int(plan["plan_id"]), int(plan["work_id"])

        def insert_id(sql: str, params: tuple) -> int:
            return int(self._execute(sql, params)["lastrowid"])

        plan_id = insert_id(
            "INSERT INTO plans (user_id, title, description, difficulty, is_endless) VALUES (%s, %s, %s, %s, %s);",
            (user_id, f"Endless {work_seconds}/{rest_seconds}", None, 1, True),
        )
        work_id = insert_id(
            "INSERT INTO planned_intervals (plan_id, name, phase_type, description, `order`, duration) VALUES (%s, %s, %s, %s, %s, %s);",
            (plan_id, "Work", "work", None, 0, work_seconds),
        )
        insert_id(
            "INSERT INTO planned_intervals (plan_id, name, phase_type, description, `order`, duration) VALUES (%s, %s, %s, %s, %s, %s);",
            (plan_id, "Rest", "rest", None, 1, rest_seconds),
        )
        return plan_id, work_id

    def createWorkout(self, user_id: int, plan_id: int) -> int:
        result = self._execute(
            """INSERT INTO workouts (user_id, plan_id) VALUES (%s, %s);""",
            (user_id, plan_id),
        )
        return int(result["lastrowid"])

    def getWorkout(self, workout_id: int, user_id: int) -> dict[str, Any] | None:
        return self._fetch_one(
            """SELECT * FROM workouts WHERE id = %s AND user_id = %s;""",
            (workout_id, user_id),
        )

    def getNextPlannedIntervalId(self, workout_id: int, plan_id: int) -> int | None:
        row = self._fetch_one(
            """SELECT pi.plan_id, pi.`order`,
                      (SELECT COUNT(*) FROM planned_intervals WHERE plan_id = pi.plan_id) AS total
               FROM workout_intervals wi
               JOIN workouts w
                 ON w.id = wi.workout_id
                AND w.plan_id = %s
                AND w.completed_at IS NULL
               JOIN planned_intervals pi ON pi.id = wi.planned_interval_id
                AND pi.plan_id = w.plan_id
               WHERE wi.workout_id = %s AND wi.completed_at IS NULL
               LIMIT 1;""",
            (plan_id, workout_id),
        )
        if row is None:
            return None
        next_order = (int(row["order"]) + 1) % int(row["total"])
        next_interval = self._fetch_one(
            """SELECT id FROM planned_intervals WHERE plan_id = %s AND `order` = %s;""",
            (row["plan_id"], next_order),
        )
        return int(next_interval["id"]) if next_interval else None

    def openWorkoutInterval(
        self, workout_id: int, planned_interval_id: int
    ) -> int | None:
        result = self._execute(
            """INSERT INTO workout_intervals (workout_id, planned_interval_id)
               SELECT w.id, pi.id
               FROM workouts w
               JOIN planned_intervals pi
                 ON pi.id = %s
                AND pi.plan_id = w.plan_id
               WHERE w.id = %s AND w.completed_at IS NULL;""",
            (planned_interval_id, workout_id),
        )
        if result["rowcount"] != 1 or result["lastrowid"] is None:
            return None
        return int(result["lastrowid"])

    def closeOpenWorkoutIntervals(self, workout_id: int) -> None:
        self._execute(
            """UPDATE workout_intervals
               SET completed_at = CURRENT_TIMESTAMP
               WHERE workout_id = %s AND completed_at IS NULL;""",
            (workout_id,),
        )

    def completeWorkout(self, workout_id: int, user_id: int) -> None:
        self._execute(
            """UPDATE workouts
               SET completed_at = CURRENT_TIMESTAMP
               WHERE id = %s AND user_id = %s AND completed_at IS NULL;""",
            (workout_id, user_id),
        )
