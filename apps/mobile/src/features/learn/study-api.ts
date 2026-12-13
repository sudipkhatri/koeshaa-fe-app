import { ApiError } from "@keoshaa/core";
import type { ApiClient, components } from "@keoshaa/api-client";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { isMockMode } from "@/lib/config";
import { keys } from "@/lib/query";

import { summariseChapters } from "./progress";
import type { Chapter, Topic } from "./types";

type ChapterIndexItem = components["schemas"]["ChapterIndexItem"];
type TopicCardRead = components["schemas"]["TopicCardRead"];
type SubjectChaptersRead = components["schemas"]["SubjectChaptersRead"];
type ChapterTopicsRead = components["schemas"]["ChapterTopicsRead"];
type ChapterFrameRead = components["schemas"]["ChapterFrameRead"];
type AccessRead = components["schemas"]["AccessRead"];
type DailySetRead = components["schemas"]["DailySetRead"];
type CandidatesRead = components["schemas"]["CandidatesRead"];
type WeekRead = components["schemas"]["WeekRead"];

const LIST_STALE_MS = 15_000;

export function mapChapterItem(item: ChapterIndexItem, index: number): Chapter {
  return {
    index,
    chapterId: item.id,
    name: { en: item.name, ne: item.name },
    locked: item.locked,
    learnt: item.learnt,
    ideasTotal: item.ideas_total,
    dueToday: item.due_today,
    videoCount: item.video_count,
    reviewed: item.reviewed,
  };
}

export function mapTopicCard(item: TopicCardRead, index: number): Topic {
  return {
    index,
    topicId: item.id,
    kind: item.has_video ? "video" : "notes",
    title: { en: item.name, ne: item.name },
    detail: { en: item.question_title, ne: item.question_title },
    learnt: item.learnt,
    ideas: item.ideas,
    dueToday: item.due_today,
    hasVideo: item.has_video,
    stepSlug: item.step_slug,
  };
}

export function chaptersFromIndex(items: readonly ChapterIndexItem[]): {
  chapters: Chapter[];
  doneCount: number;
  currentPercent: number;
} {
  const chapters = items.map(mapChapterItem);
  return { chapters, ...summariseChapters(chapters) };
}

export function useAccess(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.access,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<AccessRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/access");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

/** The chapter list request, shared by `useSubjectChapters` and code that fetches it on demand. */
export function subjectChaptersQuery(api: ApiClient | null, subjectId: string) {
  return queryOptions({
    queryKey: keys.subjectChapters(subjectId),
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<SubjectChaptersRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/subjects/{subject_id}/chapters", {
        params: { path: { subject_id: subjectId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useSubjectChapters(subjectId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    ...subjectChaptersQuery(api, subjectId ?? ""),
    enabled: enabled && !mocks && Boolean(subjectId) && api !== null,
  });
}

export function useChapterFrame(chapterId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.chapter(chapterId ?? ""),
    enabled: enabled && !mocks && Boolean(chapterId) && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<ChapterFrameRead> => {
      if (!api || !chapterId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/chapters/{chapter_id}", {
        params: { path: { chapter_id: chapterId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useChapterTopics(chapterId: string | undefined, enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.chapterTopics(chapterId ?? ""),
    enabled: enabled && !mocks && Boolean(chapterId) && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<ChapterTopicsRead> => {
      if (!api || !chapterId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/chapters/{chapter_id}/topics", {
        params: { path: { chapter_id: chapterId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useHideUpdateNotice(chapterId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!api) throw new Error("no api");
      await api.POST("/api/v1/me/chapters/{chapter_id}/update-notice/hide", {
        params: { path: { chapter_id: chapterId } },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.chapterTopics(chapterId) });
    },
  });
}

export function useSaveReadingPosition(chapterId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ topicId, stepSlug }: { topicId: string; stepSlug: string }) => {
      if (!api) throw new Error("no api");
      await api.PUT("/api/v1/me/reading-positions/{topic_id}", {
        params: { path: { topic_id: topicId } },
        body: { step_slug: stepSlug },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.chapterTopics(chapterId) });
    },
  });
}

/** 404 `NO_SET_YET` is a normal empty day — returns null. */
export function useDailySetToday(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.dailySetToday,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    retry: (count, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return count < 2;
    },
    queryFn: async (): Promise<DailySetRead | null> => {
      if (!api) throw new Error("no api");
      try {
        const { data } = await api.GET("/api/v1/me/daily-sets/today");
        return data?.data ?? null;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

export function usePracticeCandidates(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.practiceCandidates,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<CandidatesRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/practice/candidates");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useWeek(enabled = true) {
  const api = useApi();
  const mocks = isMockMode();
  return useQuery({
    queryKey: keys.week,
    enabled: enabled && !mocks && api !== null,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<WeekRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/week");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}
