import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { HiitTimer, type StartRequest } from "#/components/timer/HiitTimer";
import {
  finishWorkoutWorkoutsWorkoutIdFinishPost,
  startEndlessWorkoutWorkoutsEndlessPost,
  transitionWorkoutWorkoutsWorkoutIdTransitionPost,
} from "#/__generated__/sdk.gen";
import { plansQueryOptions } from "#/services/queries";

export const Route = createFileRoute("/_authenticated/timer")({
  component: TimerPage,
});

interface WorkoutContext {
  workoutId: number;
}

function TimerPage() {
  const queryClient = useQueryClient();
  const workoutRef = useRef<WorkoutContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStartRequested = useCallback(
    async ({ workSeconds, restSeconds }: StartRequest): Promise<boolean> => {
      if (workoutRef.current !== null) return true;
      setError(null);
      try {
        const result = await startEndlessWorkoutWorkoutsEndlessPost({
          body: { work_seconds: workSeconds, rest_seconds: restSeconds },
        });
        const data = result.data;
        if (!data) {
          setError("Couldn't start workout — please try again.");
          return false;
        }
        workoutRef.current = {
          workoutId: data.workout_id,
        };
        void queryClient.invalidateQueries({ queryKey: plansQueryOptions.queryKey });
        return true;
      } catch {
        setError("Couldn't start workout — please try again.");
        return false;
      }
    },
    [queryClient],
  );

  const handlePhaseChange = useCallback(() => {
    const workout = workoutRef.current;
    if (workout === null) return;
    void transitionWorkoutWorkoutsWorkoutIdTransitionPost({
      path: { workout_id: workout.workoutId },
    });
  }, []);

  const finishWorkout = useCallback(() => {
    const workout = workoutRef.current;
    if (workout === null) return;
    workoutRef.current = null;
    void finishWorkoutWorkoutsWorkoutIdFinishPost({
      path: { workout_id: workout.workoutId },
    });
  }, []);

  const handleReset = useCallback(() => {
    finishWorkout();
  }, [finishWorkout]);

  useEffect(() => {
    return () => {
      finishWorkout();
    };
  }, [finishWorkout]);

  return (
    <div className="space-y-6">
      {error && (
        <div className="border-2 border-destructive bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</div>
      )}

      <HiitTimer onStartRequested={handleStartRequested} onPhaseChange={handlePhaseChange} onReset={handleReset} />
    </div>
  );
}
