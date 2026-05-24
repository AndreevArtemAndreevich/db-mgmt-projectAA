import { queryOptions } from "@tanstack/react-query";
import {
  getPlansPlanIdGet,
  getOverviewUsersMeOverviewGet,
  listPlansGet,
  listWorkoutsGet,
  detailWorkoutsWorkoutIdGet,
  meMeGet,
} from "#/__generated__/sdk.gen";
import { ApiError } from "./api";

export const meQueryOptions = queryOptions({
  queryKey: ["me"] as const,
  queryFn: async () => {
    const result = await meMeGet();
    if (!result.data) {
      throw new ApiError(result.response?.status, "Unable to load current user");
    }
    return result.data.user;
  },
  staleTime: 5 * 60 * 1000,
  retry: false,
});

export const plansQueryOptions = queryOptions({
  queryKey: ["plans"] as const,
  queryFn: async () => {
    const result = await listPlansGet();
    if (!result.data) {
      throw new ApiError(result.response?.status, "Unable to load plans");
    }
    return result.data.plans;
  },
});

export const workoutsQueryOptions = queryOptions({
  queryKey: ["workouts"] as const,
  queryFn: async () => {
    const result = await listWorkoutsGet();
    if (!result.data) {
      throw new ApiError(result.response?.status, "Unable to load workouts");
    }
    return result.data.workouts;
  },
});

export const planDetailQueryOptions = (planId: number) =>
  queryOptions({
    queryKey: ["plans", planId] as const,
    queryFn: async () => {
      const result = await getPlansPlanIdGet({ path: { plan_id: planId } });
      if (!result.data) {
        throw new ApiError(result.response?.status, "Unable to load plan");
      }
      return result.data;
    },
  });

export const workoutDetailQueryOptions = (workout_id: number) =>
  queryOptions({
    queryKey: ["workout", workout_id] as const,
    queryFn: async () => {
      const result = await detailWorkoutsWorkoutIdGet({ path: { workout_id } });
      if (!result.data) {
        throw new ApiError(result.response?.status, "Unable to load workout details");
      }
      return result.data;
    },
  });

export const overviewQueryOptions = queryOptions({
  queryKey: ["overview"] as const,
  queryFn: async () => {
    const result = await getOverviewUsersMeOverviewGet();
    if (!result.data) {
      throw new ApiError(result.response?.status, "Unable to load overview");
    }
    return result.data;
  },
});
