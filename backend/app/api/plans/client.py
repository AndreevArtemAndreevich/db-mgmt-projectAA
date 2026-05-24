from app.db.client import BaseClient


class Client(BaseClient):
    def getPlans(self, user_id: int):
        return self._fetch_many(
            """SELECT * FROM plans WHERE user_id = %s AND is_endless = FALSE ORDER BY created_at DESC;""",
            (user_id,),
        )

    def getPlan(self, plan_id: int, user_id: int):
        return self._fetch_one(
            """SELECT * FROM plans WHERE id = %s AND user_id = %s;""",
            (plan_id, user_id),
        )

    def getPlannedIntervals(self, plan_id: int):
        return self._fetch_many(
            """SELECT * FROM planned_intervals WHERE plan_id = %s ORDER BY `order`;""",
            (plan_id,),
        )
