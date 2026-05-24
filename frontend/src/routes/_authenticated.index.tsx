import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "#/components/ui/card";
import { Badge, difficultyColorClass } from "#/components/ui/badge";
import { plansQueryOptions } from "#/services/queries";

export const Route = createFileRoute("/_authenticated/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQueryOptions),
  component: Home,
});

function Home() {
  const { data: plans } = useSuspenseQuery(plansQueryOptions);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan) => (
        <Link key={plan.id} to="/plans/$planId" params={{ planId: String(plan.id) }} className="group h-full">
          <Card className="h-full transition-all group-hover:shadow-[4px_4px_0px_rgba(0,0,0,1)]">
            <CardHeader>
              <CardTitle className="truncate text-base font-bold uppercase">{plan.title}</CardTitle>
              <CardDescription className="line-clamp-3 min-h-[3lh]">{plan.description}</CardDescription>
              <CardAction>
                <Badge className={difficultyColorClass(plan.difficulty)}>{plan.difficulty}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              {new Date(plan.created_at).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
