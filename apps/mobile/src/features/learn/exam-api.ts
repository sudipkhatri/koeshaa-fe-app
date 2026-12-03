import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";
import { useMutation, useQuery } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { isMockMode } from "@/lib/config";
import { keys } from "@/lib/query";

export type ChapterExam = components["schemas"]["ExamRead"];
export type SavedItemType = components["schemas"]["SavedItemType"];

const EXAM_STALE_MS = 60_000;

export function useChapterExam(chapterId: string | undefined, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: keys.chapterExam(chapterId ?? ""),
    enabled: enabled && !isMockMode() && Boolean(chapterId) && api !== null,
    staleTime: EXAM_STALE_MS,
    queryFn: async (): Promise<ChapterExam> => {
      if (!api || !chapterId) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/chapters/{chapter_id}/exam", {
        params: { path: { chapter_id: chapterId } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

export function useSavedItem(itemType: SavedItemType) {
  const api = useApi();
  return useMutation({
    mutationFn: async ({ itemId, saved }: { itemId: string; saved: boolean }) => {
      if (!api) throw new Error("no api");
      if (saved) {
        await api.PUT("/api/v1/me/saved-items", {
          body: { item_type: itemType, item_id: itemId },
        });
        return;
      }
      await api.DELETE("/api/v1/me/saved-items/{item_type}/{item_id}", {
        params: { path: { item_type: itemType, item_id: itemId } },
      });
    },
  });
}
