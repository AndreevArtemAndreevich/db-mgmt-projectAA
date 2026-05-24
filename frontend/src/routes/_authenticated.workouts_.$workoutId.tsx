import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#/components/ui/card";
import { Badge, difficultyColorClass, phaseColorClass } from "#/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#/components/ui/table";
import { buttonVariants } from "#/components/ui/button";
import { workoutDetailQueryOptions } from "#/services/queries";

export const Route = createFileRoute("/_authenticated/workouts_/$workoutId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(workoutDetailQueryOptions(Number(params.workoutId))),
  component: WorkoutDetail,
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

function WorkoutDetail() {
  const { workoutId } = Route.useParams();
  const {
    data: { workoutDetail },
  } = useSuspenseQuery(workoutDetailQueryOptions(Number(workoutId)));

  const { details, intervals } = workoutDetail;

  return (
    <div className="space-y-6">
      <Link to="/workouts" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ArrowLeft aria-hidden="true" />
        Back
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold uppercase">{details.title}</CardTitle>
              {details.description && <CardDescription className="mt-1">{details.description}</CardDescription>}
            </div>
            <span>
              Difficulty:&nbsp;
              <Badge className={difficultyColorClass(details.difficulty)}>{details.difficulty}</Badge>
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-1 text-xs text-muted-foreground">
          <p>Started {formatDate(details.started_at)}</p>
          {details.completed_at && <p>Completed {formatDate(details.completed_at)}</p>}
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-widest">Intervals</h2>
        {intervals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No intervals yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Phase</TableHead>
                <TableHead>Planned</TableHead>
                <TableHead>Actual</TableHead>
                <TableHead>Pause</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {intervals.map((interval, index) => {
                const actual = interval.completed_at
                  ? Math.round(
                      (new Date(interval.completed_at).getTime() - new Date(interval.started_at).getTime()) / 1000,
                    )
                  : null;
                return (
                  <TableRow key={interval.id}>
                    <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                    <TableCell className="font-medium">{interval.name}</TableCell>
                    <TableCell>
                      <Badge className={phaseColorClass[interval.phase_type as keyof typeof phaseColorClass]}>
                        {interval.phase_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{formatDuration(interval.planned_duration)}</TableCell>
                    <TableCell className="tabular-nums">
                      {actual !== null ? formatDuration(actual) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {interval.pause ? (
                        <span className="text-muted-foreground">+{formatDuration(interval.pause)}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
