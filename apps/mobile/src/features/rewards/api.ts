import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";
import { useInfiniteQuery } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

export type SparksPage = components["schemas"]["SparksRead"];
export type SparkEntry = components["schemas"]["SparkEntryRead"];
export type SparkReason = components["schemas"]["SparkReason"];

const LEDGER_STALE_MS = 30_000;
const PAGE_SIZE = 20;

const EMPTY_PAGE: SparksPage = {
  balance: { earned: 0, spent: 0, waiting: 0 },
  entries: [],
  next_cursor: null,
};

export function useSparks() {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: keys.sparks,
    initialPageParam: null as string | null,
    staleTime: LEDGER_STALE_MS,
    queryFn: async ({ pageParam }): Promise<SparksPage> => {
      if (!api) return EMPTY_PAGE;
      const { data } = await api.GET("/api/v1/me/sparks", {
        params: { query: { limit: PAGE_SIZE, ...(pageParam ? { cursor: pageParam } : {}) } },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  });
}
