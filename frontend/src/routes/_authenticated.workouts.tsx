import { Badge, difficultyColorClass } from "#/components/ui/badge";
import { buttonVariants } from "#/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#/components/ui/table";
import { workoutsQueryOptions } from "#/services/queries";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/_authenticated/workouts")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workoutsQueryOptions),
  component: WorkoutList,
});

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function WorkoutList() {
  const { data: workouts } = useSuspenseQuery(workoutsQueryOptions);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-widest">Workouts</h2>
        {workouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Workouts yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Intervals</TableHead>
                <TableHead>Total Duration</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Completed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workouts.map((workout) => (
                <TableRow key={workout.id}>
                  <TableCell className="font-medium">
                    <Link
                      to="/workouts/$workoutId"
                      params={{ workoutId: String(workout.id) }}
                      className="hover:underline"
                    >
                      {workout.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge className={difficultyColorClass(workout.difficulty)}>{workout.difficulty}</Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{workout.intervalCount}</TableCell>
                  <TableCell className="tabular-nums">{formatDuration(workout.totalDuration)}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(workout.started_at)}</TableCell>
                  <TableCell className="tabular-nums">
                    {workout.completed_at ? (
                      formatDate(workout.completed_at)
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
