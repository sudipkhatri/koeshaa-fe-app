import { ApiError } from "@keoshaa/core";
import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { isMockMode } from "@/lib/config";
import { keys } from "@/lib/query";

type ExerciseRead = components["schemas"]["ExerciseRead"];
type TopicReadRead = components["schemas"]["TopicReadRead"];
type VideoSourceRead = components["schemas"]["VideoSourceRead"];
type ExamYearsRead = components["schemas"]["ExamYearsRead"];
type FirstMinuteRead = components["schemas"]["FirstMinuteRead"];
type OverviewRead = components["schemas"]["OverviewRead"];
type SearchRead = components["schemas"]["SearchRead"];
type PromptDismissalRead = components["schemas"]["PromptDismissalRead"];
type DashboardLayoutRead = components["schemas"]["DashboardLayoutRead"];
type DashboardLayoutIn = components["schemas"]["DashboardLayoutIn"];

const LIST_STALE_MS = 15_000;
const DETAIL_STALE_MS = 30_000;

export function useChapterExercise(chapterId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.chapterExercise(chapterId ?? ""),
    enabled: enabled && !mocks && Boolean(chapterId) && api !== null,
    staleTime: DETAIL_STALE_MS,
    queryFn: async (): Promise<ExerciseRead> => {
      if (!api || !chapterId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/chapters/{chapter_id}/exercise", {
        params: { path: { chapter_id: chapterId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useTopic(topicId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.topic(topicId ?? ""),
    enabled: enabled && !mocks && Boolean(topicId) && api !== null,
    staleTime: DETAIL_STALE_MS,
    queryFn: async (): Promise<TopicReadRead> => {
      if (!api || !topicId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/topics/{topic_id}", {
        params: { path: { topic_id: topicId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useVideoSource(videoId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.videoSource(videoId ?? ""),
    enabled: enabled && !mocks && Boolean(videoId) && api !== null,
    staleTime: 60_000,
    queryFn: async (): Promise<VideoSourceRead> => {
      if (!api || !videoId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/videos/{video_id}/source", {
        params: { path: { video_id: videoId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useExamYears(ideaId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.examYears(ideaId ?? ""),
    enabled: enabled && !mocks && Boolean(ideaId) && api !== null,
    staleTime: DETAIL_STALE_MS,
    queryFn: async (): Promise<ExamYearsRead> => {
      if (!api || !ideaId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/ideas/{idea_id}/exam-years", {
        params: { path: { idea_id: ideaId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useFirstMinute(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.firstMinute,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<FirstMinuteRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/first-minute");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useOverview(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.overview,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<OverviewRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/overview");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

/** Search within a course. Disabled until `q` is at least 2 characters and `courseId` is known. */
export function useSearch(q: string, courseId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  const trimmed = q.trim();
  return useQuery({
    queryKey: keys.search(trimmed, courseId ?? ""),
    enabled: enabled && !mocks && Boolean(courseId) && trimmed.length >= 2 && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async () => {
      if (!api || !courseId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/search", {
        params: { query: { q: trimmed, course_id: courseId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      // openapi-typescript widens Span tuples to number[][]; assert the schema type.
      return data.data as SearchRead;
    },
  });
}

export function usePromptDismissals(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.promptDismissals,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<PromptDismissalRead[]> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/prompts/dismissals");
      return data?.data ?? [];
    },
  });
}

export function useDashboardLayout(dashboard: string, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.dashboardLayout(dashboard),
    enabled: enabled && !mocks && Boolean(dashboard) && api !== null,
    staleTime: DETAIL_STALE_MS,
    queryFn: async (): Promise<DashboardLayoutRead | null> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/dashboard-layout", {
        params: { query: { dashboard } },
      });
      return data?.data ?? null;
    },
  });
}

export function useSaveDashboardLayout(dashboard: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: DashboardLayoutIn): Promise<DashboardLayoutRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.PUT("/api/v1/me/dashboard-layout", {
        params: { query: { dashboard } },
        body,
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    onSuccess: (layout) => {
      queryClient.setQueryData(keys.dashboardLayout(dashboard), layout);
    },
  });
}

export function useResetDashboardLayout(dashboard: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!api) throw new Error("no api");
      await api.DELETE("/api/v1/me/dashboard-layout", {
        params: { query: { dashboard } },
      });
    },
    onSuccess: () => {
      queryClient.setQueryData(keys.dashboardLayout(dashboard), null);
    },
  });
}
