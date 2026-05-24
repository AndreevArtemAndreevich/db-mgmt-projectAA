import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, Award, Clock, Dumbbell, Play, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "#/components/ui/card";
import { Badge } from "#/components/ui/badge";
import { buttonVariants } from "#/components/ui/button";
import { overviewQueryOptions } from "#/services/queries";
import type { MonthlyActivity, WeeklyActivity } from "#/__generated__/types.gen";

export const Route = createFileRoute("/_authenticated/overview")({
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQueryOptions),
  component: Overview,
});

function formatDuration(seconds: number): string {
  if (seconds === 0) return "0s";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function monthName(month: number): string {
  return new Date(2000, month - 1, 1).toLocaleString(undefined, { month: "short" });
}

function weekLabel(weekStart: string): string {
  return new Date(weekStart).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function statusBadgeClass(status: string): string {
  if (status === "completed") return "bg-green-500 text-white";
  return "bg-yellow-400 text-black";
}

function Overview() {
  const { data: overview } = useSuspenseQuery(overviewQueryOptions);
  const { profile, totals, activity, recent_workouts, active_workout, active_workout_count } = overview;

  const hasAnyData = recent_workouts.length > 0;
  const weeklyDesc = [...activity.weekly].reverse();
  const monthlyDesc = [...activity.monthly].reverse();
  const maxWeeklyWorkouts = Math.max(...weeklyDesc.map((w) => w.completed_workouts), 1);
  const maxMonthlyWorkouts = Math.max(...monthlyDesc.map((m) => m.completed_workouts), 1);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest">Overview</h2>
        <p className="text-xs text-muted-foreground mt-1">Welcome back, {profile.username}</p>
      </div>

      {/* Active / incomplete workout banner */}
      {active_workout && (
        <div className="border-2 border-yellow-400 bg-yellow-50 dark:bg-yellow-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Play className="text-yellow-600 shrink-0" size={20} aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">
                Active workout{active_workout_count > 1 ? ` (${active_workout_count} unfinished)` : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {active_workout.plan_title} · started {formatDate(active_workout.started_at)}
              </p>
            </div>
          </div>
          <Link
            to="/workouts/$workoutId"
            params={{ workoutId: String(active_workout.id) }}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View workout
          </Link>
        </div>
      )}

      {/* Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Dumbbell size={14} aria-hidden="true" />
              Workouts done
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums">{totals.completed_workouts}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Clock size={14} aria-hidden="true" />
              Total training
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums">{formatDuration(totals.total_training_seconds)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Award size={14} aria-hidden="true" />
              Current streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums">
              {totals.current_streak_days}
              <span className="text-base font-normal text-muted-foreground ml-1">days</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {!hasAnyData && (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <Dumbbell className="mx-auto text-muted-foreground" size={36} aria-hidden="true" />
            <p className="font-semibold">No workouts yet</p>
            <p className="text-sm text-muted-foreground">Start a plan or jump into the timer to log your first session.</p>
            <div className="flex justify-center gap-3 flex-wrap">
              <Link to="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Browse plans
              </Link>
              <Link to="/timer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Open timer
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {hasAnyData && (
        <>
          {/* Recent workouts */}
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
              <Activity size={14} aria-hidden="true" />
              Recent workouts
            </h3>
            <div className="space-y-2">
              {recent_workouts.map((w) => (
                <Link
                  key={w.id}
                  to="/workouts/$workoutId"
                  params={{ workoutId: String(w.id) }}
                  className="block group"
                >
                  <div className="border border-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all group-hover:shadow-[3px_3px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center gap-3">
                      <Badge className={statusBadgeClass(w.status)}>{w.status}</Badge>
                      <span className="font-medium text-sm">{w.plan_title}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground tabular-nums">
                      <span>{formatShortDate(w.started_at)}</span>
                      {w.actual_duration_seconds > 0 && (
                        <span>{formatDuration(w.actual_duration_seconds)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Activity charts */}
          {(weeklyDesc.length > 0 || monthlyDesc.length > 0) && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Weekly */}
              {weeklyDesc.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                    <TrendingUp size={14} aria-hidden="true" />
                    Weekly activity
                  </h3>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="space-y-2">
                        {weeklyDesc.map((week: WeeklyActivity) => (
                          <div key={week.week_start} className="flex items-center gap-2 text-xs">
                            <span className="w-16 shrink-0 text-muted-foreground">{weekLabel(week.week_start)}</span>
                            <div className="flex-1 bg-muted h-4 overflow-hidden">
                              <div
                                className="h-4 bg-foreground transition-all"
                                style={{ width: `${(week.completed_workouts / maxWeeklyWorkouts) * 100}%` }}
                              />
                            </div>
                            <span className="w-6 tabular-nums text-right">{week.completed_workouts}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Monthly */}
              {monthlyDesc.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                    <TrendingUp size={14} aria-hidden="true" />
                    Monthly activity
                  </h3>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="space-y-2">
                        {monthlyDesc.map((month: MonthlyActivity) => (
                          <div key={`${month.year}-${month.month}`} className="flex items-center gap-2 text-xs">
                            <span className="w-16 shrink-0 text-muted-foreground">
                              {monthName(month.month)} {month.year}
                            </span>
                            <div className="flex-1 bg-muted h-4 overflow-hidden">
                              <div
                                className="h-4 bg-foreground transition-all"
                                style={{ width: `${(month.completed_workouts / maxMonthlyWorkouts) * 100}%` }}
                              />
                            </div>
                            <span className="w-6 tabular-nums text-right">{month.completed_workouts}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
