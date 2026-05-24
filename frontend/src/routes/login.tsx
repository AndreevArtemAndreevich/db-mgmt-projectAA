import type { FormEvent } from "react";
import { useState } from "react";
import { createFileRoute, isRedirect, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn } from "lucide-react";
import { Alert, AlertDescription } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { loginLoginPost } from "#/__generated__/sdk.gen";
import { ApiError, isUnauthorized } from "#/services/api";
import { meQueryOptions } from "#/services/queries";

type LoginSearch = {
  redirect?: string;
};

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  beforeLoad: async ({ context, search }) => {
    let isAuthed = false;
    try {
      await context.queryClient.ensureQueryData(meQueryOptions);
      isAuthed = true;
    } catch (error) {
      if (isRedirect(error)) throw error;
      if (!isUnauthorized(error)) throw error;
    }
    if (isAuthed) {
      throw redirect({ to: search.redirect ?? "/" });
    }
  },
  component: Login,
});

function Login() {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/login" });
  const router = useRouter();
  const queryClient = useQueryClient();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const username = formData.get("username");
    const password = formData.get("password");
    const trimmedUsername = typeof username === "string" ? username.trim() : "";
    const currentPassword = typeof password === "string" ? password : "";

    if (!trimmedUsername || !currentPassword) {
      setError("Enter a username and password.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const result = await loginLoginPost({
        body: { username: trimmedUsername, password: currentPassword },
      });

      if (!result.data) {
        throw new ApiError(result.response?.status, "Unable to sign in");
      }

      queryClient.setQueryData(meQueryOptions.queryKey, result.data.user);
      await router.invalidate();
      await navigate({ to: search.redirect ?? "/" });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError("Invalid username or password.");
      } else {
        setError("Unable to sign in. Try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <form className="w-full max-w-sm" onSubmit={handleSubmit}>
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Sign in</CardTitle>
            <CardDescription>DB Management Project</CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  autoComplete="username"
                  autoFocus
                  name="username"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  autoComplete="current-password"
                  name="password"
                  type="password"
                />
              </div>
            </div>

            {error ? (
              <Alert className="mt-4" variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button className="mt-6 w-full" disabled={isSubmitting} type="submit">
              <LogIn aria-hidden="true" />
              {isSubmitting ? "Signing in" : "Sign in"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </main>
  );
}
