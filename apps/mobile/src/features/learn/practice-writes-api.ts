import { ApiError } from "@keoshaa/core";
import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

type AnswerIn = components["schemas"]["AnswerIn"];
type AttemptStartIn = components["schemas"]["AttemptStartIn"];
type AttemptRead = components["schemas"]["AttemptRead"];
type AttemptResultRead = components["schemas"]["AttemptResultRead"];
type QuickCheckResultIn = components["schemas"]["QuickCheckResultIn"];
type DailySetIn = components["schemas"]["DailySetIn"];
type DailySetRead = components["schemas"]["DailySetRead"];

/** Batch answers for Today / revise / checks. Safe to resend the same ids. */
export function useSubmitAnswers() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answers: AnswerIn[]) => {
      if (!api) throw new Error("no api");
      await api.POST("/api/v1/me/answers", { body: { answers } });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.dailySetToday });
      void queryClient.invalidateQueries({ queryKey: keys.practiceCandidates });
      void queryClient.invalidateQueries({ queryKey: keys.week });
      void queryClient.invalidateQueries({ queryKey: keys.reviseAll });
    },
  });
}

export function useStartAttempt() {
  const api = useApi();
  return useMutation({
    mutationFn: async (body: AttemptStartIn): Promise<AttemptRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.POST("/api/v1/me/attempts", { body });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useFinishAttempt() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      attemptId,
      answerIds,
    }: {
      attemptId: string;
      answerIds: string[];
    }): Promise<AttemptResultRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.POST("/api/v1/me/attempts/{attempt_id}/finish", {
        params: { path: { attempt_id: attemptId } },
        body: { answer_ids: answerIds },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.week });
      void queryClient.invalidateQueries({ queryKey: keys.practiceCandidates });
    },
  });
}

export function useGuessFirstShown() {
  const api = useApi();
  return useMutation({
    mutationFn: async (ideaId: string) => {
      if (!api) throw new Error("no api");
      await api.POST("/api/v1/me/ideas/{idea_id}/guess-first-shown", {
        params: { path: { idea_id: ideaId } },
      });
    },
  });
}

export function useSubmitQuickCheckResults() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ topicId, body }: { topicId: string; body: QuickCheckResultIn }) => {
      if (!api) throw new Error("no api");
      await api.POST("/api/v1/me/quick-checks/{topic_id}/results", {
        params: { path: { topic_id: topicId } },
        body,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.practiceCandidates });
      void queryClient.invalidateQueries({ queryKey: keys.week });
    },
  });
}

export function useRevealDailySet() {
  const api = useApi();
  return useMutation({
    mutationFn: async (setId: string) => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/daily-sets/{set_id}/reveal", {
        params: { path: { set_id: setId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

type ExtraIn = components["schemas"]["ExtraIn"];

/**
 * Store today's set built on the device. First writer wins: on 409 the stored set is loaded
 * via `GET /me/daily-sets/today` (the error envelope's `data` is not on `ApiError`).
 */
export function usePutDailySetDay() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ day, body }: { day: string; body: DailySetIn }): Promise<DailySetRead> => {
      if (!api) throw new Error("no api");
      try {
        const { data } = await api.PUT("/api/v1/me/daily-sets/{day}", {
          params: { path: { day } },
          body,
        });
        if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
        return data.data;
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409) throw error;
        const { data } = await api.GET("/api/v1/me/daily-sets/today");
        if (!data?.data) throw error;
        return data.data;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.dailySetToday });
      void queryClient.invalidateQueries({ queryKey: keys.home });
    },
  });
}

export function useAppendDailyExtra() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ setId, extra }: { setId: string; extra: ExtraIn }) => {
      if (!api) throw new Error("no api");
      const { data } = await api.POST("/api/v1/me/daily-sets/{set_id}/extras", {
        params: { path: { set_id: setId } },
        body: extra,
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.dailySetToday });
    },
  });
}

export function useSetTomorrowIdea() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ setId, ideaId }: { setId: string; ideaId: string }) => {
      if (!api) throw new Error("no api");
      const { data } = await api.PATCH("/api/v1/me/daily-sets/{set_id}", {
        params: { path: { set_id: setId } },
        body: { tomorrow_idea_id: ideaId },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.dailySetToday });
    },
  });
}
