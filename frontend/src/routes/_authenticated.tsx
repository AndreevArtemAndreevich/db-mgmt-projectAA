import { Link, Outlet, createFileRoute, isRedirect, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LogOut, Timer, Notebook, LayoutDashboard } from "lucide-react";
import { Button, buttonVariants } from "#/components/ui/button";
import { logoutLogoutPost } from "#/__generated__/sdk.gen";
import { isUnauthorized } from "#/services/api";
import { meQueryOptions } from "#/services/queries";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context, location }) => {
    try {
      await context.queryClient.ensureQueryData(meQueryOptions);
    } catch (error) {
      if (isRedirect(error)) throw error;
      if (isUnauthorized(error)) {
        throw redirect({
          to: "/login",
          search: { redirect: location.href },
        });
      }
      throw error;
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { data: currentUser } = useSuspenseQuery(meQueryOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();

  async function handleLogout() {
    try {
      await logoutLogoutPost();
    } finally {
      queryClient.removeQueries({ queryKey: meQueryOptions.queryKey });
      await router.invalidate();
      await navigate({ to: "/login" });
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-4 border-foreground">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <div>
            <h1 className="text-sm font-bold uppercase tracking-widest text-accent-bold">Hiiting Time</h1>
            <p className="text-xs text-muted-foreground">Signed in as {currentUser.username}</p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/overview" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <LayoutDashboard aria-hidden="true" />
              Overview
            </Link>

            <Link to="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Notebook aria-hidden="true" />
              Plans
            </Link>

            <Link to="/workouts" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Notebook aria-hidden="true" />
              Workouts
            </Link>
            <Link to="/timer" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Timer aria-hidden="true" />
              Timer
            </Link>
            <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
              <LogOut aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        <Outlet />
      </main>
    </div>
  );
}
