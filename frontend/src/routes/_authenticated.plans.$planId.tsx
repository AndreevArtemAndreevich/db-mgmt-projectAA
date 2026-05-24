import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#/components/ui/card";
import { Badge, difficultyColorClass, phaseColorClass } from "#/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#/components/ui/table";
import { buttonVariants } from "#/components/ui/button";
import { planDetailQueryOptions } from "#/services/queries";

export const Route = createFileRoute("/_authenticated/plans/$planId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(planDetailQueryOptions(Number(params.planId))),
  component: PlanDetail,
});

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function PlanDetail() {
  const { planId } = Route.useParams();
  const {
    data: { plan, intervals },
  } = useSuspenseQuery(planDetailQueryOptions(Number(planId)));

  return (
    <div className="space-y-6">
      <Link to="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ArrowLeft aria-hidden="true" />
        Back
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold uppercase">{plan.title}</CardTitle>
              {plan.description && <CardDescription className="mt-1">{plan.description}</CardDescription>}
            </div>
            <span>
              Difficulty:&nbsp;
              <Badge className={difficultyColorClass(plan.difficulty)}>{plan.difficulty}</Badge>
            </span>
          </div>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground">
          Created {new Date(plan.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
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
                <TableHead>Duration</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {intervals.map((interval) => (
                <TableRow key={interval.id}>
                  <TableCell className="text-muted-foreground">{interval.order}</TableCell>
                  <TableCell className="font-medium">{interval.name}</TableCell>
                  <TableCell>
                    <Badge className={phaseColorClass[interval.phase_type]}>{interval.phase_type}</Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{formatDuration(interval.duration)}</TableCell>
                  <TableCell className="text-muted-foreground">{interval.description ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
