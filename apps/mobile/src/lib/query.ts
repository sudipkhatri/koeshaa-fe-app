import { ApiError } from "@keoshaa/core";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { shouldReport, shouldRetry } from "./errors";
import { reportError } from "./report";

/** Reports once per failed query or mutation (after retries); context carries no personal data. */
function reportFailure(source: "query" | "mutation", error: unknown): void {
  if (!shouldReport(error)) return;
  reportError(error, {
    source,
    ...(error instanceof ApiError
      ? {
          status: error.status,
          code: error.code,
          ...(error.requestId ? { requestId: error.requestId } : {}),
        }
      : {}),
  });
}

export function createQueryClient(options: { retry?: boolean; gcTime?: number } = {}): QueryClient {
  const gcTime = options.gcTime === undefined ? {} : { gcTime: options.gcTime };
  return new QueryClient({
    queryCache: new QueryCache({ onError: (error) => reportFailure("query", error) }),
    mutationCache: new MutationCache({ onError: (error) => reportFailure("mutation", error) }),
    defaultOptions: {
      queries: {
        retry: options.retry === false ? false : shouldRetry,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        refetchOnWindowFocus: false,
        ...gcTime,
      },
      mutations: { retry: false, ...gcTime },
    },
  });
}

/** One factory per feature so keys are never ad-hoc strings (data-fetching.md). */
export const keys = {
  me: ["me"] as const,
  devices: ["me", "devices"] as const,
  children: ["me", "children"] as const,
  childDevices: (childId: string) => ["me", "children", childId, "devices"] as const,
  invitations: ["me", "guardian-invitations"] as const,
  notifications: ["notifications"] as const,
  unreadCount: ["notifications", "unread"] as const,
  notificationPrefs: ["notifications", "preferences"] as const,
  enrollments: ["me", "enrollments"] as const,
  home: ["me", "home"] as const,
  starredSubjects: ["me", "starred-subjects"] as const,
  prompts: ["me", "prompts"] as const,
  academicYear: ["catalog", "academic-year"] as const,
  grades: ["catalog", "grade-levels"] as const,
  pool: (grade: string, stream: string | null) => ["catalog", "pool", grade, stream] as const,
  freeSlice: (grade: string, stream: string | null) =>
    ["catalog", "free-slice", grade, stream] as const,
  access: ["me", "access"] as const,
  subjects: ["me", "subjects"] as const,
  chapters: ["me", "chapters"] as const,
  subjectChapters: (subjectId: string) => ["me", "subjects", subjectId, "chapters"] as const,
  chapter: (chapterId: string) => ["me", "chapters", chapterId] as const,
  chapterTopics: (chapterId: string) => ["me", "chapters", chapterId, "topics"] as const,
  dailySetToday: ["me", "daily-sets", "today"] as const,
  practiceCandidates: ["me", "practice", "candidates"] as const,
  week: ["me", "week"] as const,
  overview: ["me", "overview"] as const,
  firstMinute: ["me", "first-minute"] as const,
  search: (q: string, courseId: string) => ["me", "search", courseId, q] as const,
  topic: (topicId: string) => ["me", "topics", topicId] as const,
  videoSource: (videoId: string) => ["me", "videos", videoId, "source"] as const,
  chapterExercise: (chapterId: string) => ["me", "chapters", chapterId, "exercise"] as const,
  examYears: (ideaId: string) => ["me", "ideas", ideaId, "exam-years"] as const,
  promptDismissals: ["me", "prompts", "dismissals"] as const,
  dashboardLayout: (slug: string) => ["me", "dashboard-layout", slug] as const,
  sparks: ["me", "sparks"] as const,
  reviseAll: ["me", "revise"] as const,
  revise: (type: string | null) => ["me", "revise", type ?? "all"] as const,
  reviseRemovals: ["me", "revise", "remove"] as const,
  chapterExam: (chapterId: string) => ["me", "chapters", chapterId, "exam"] as const,
  playDemo: ["me", "play", "demo"] as const,
  page: (slug: string, locale: string) => ["site-pages", slug, locale] as const,
};
