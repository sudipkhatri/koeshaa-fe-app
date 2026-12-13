import { ApiError } from "@keoshaa/core";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

import {
  reviseItemWhere,
  withoutReviseItem,
  withReviseItemRestored,
  type ReviseItem,
  type ReviseItemWhere,
  type RevisePage,
  type ReviseType,
} from "./revise-items";

const REVISE_STALE_MS = 30_000;
const SAVED_PAGE_SIZE = 30;

const EMPTY_REVISE: RevisePage = {
  missed: [],
  due: [],
  saved: [],
  missed_truncated: false,
  due_truncated: false,
  saved_next_cursor: null,
  counts_by_type: {},
};

type ReviseData = InfiniteData<RevisePage, string | null>;

/** Missed, due and saved items, optionally for one type; more saved items load page by page. */
export function useRevise(type: ReviseType | null) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: keys.revise(type),
    initialPageParam: null as string | null,
    staleTime: REVISE_STALE_MS,
    queryFn: async ({ pageParam }): Promise<RevisePage> => {
      if (!api) return EMPTY_REVISE;
      const { data } = await api.GET("/api/v1/me/revise", {
        params: {
          query: {
            saved_limit: SAVED_PAGE_SIZE,
            ...(type ? { type } : {}),
            ...(pageParam ? { saved_cursor: pageParam } : {}),
          },
        },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
    getNextPageParam: (page) => page.saved_next_cursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

/**
 * Removes an item from Revise straight away; progress is not changed. A refused request puts that
 * item back only, so other removals still in flight keep theirs; Revise is refetched once the last
 * removal settles.
 */
export function useRemoveFromRevise({ onFailure }: { onFailure: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: keys.reviseRemovals,
    mutationFn: async (item: ReviseItem) => {
      if (!api) throw new Error("no api");
      await api.DELETE("/api/v1/me/revise/{item_type}/{item_id}", {
        params: { path: { item_type: item.item_type, item_id: item.item_id } },
      });
    },
    onMutate: async (item) => {
      await queryClient.cancelQueries({ queryKey: keys.reviseAll });
      const restorations: { queryKey: readonly unknown[]; where: ReviseItemWhere }[] = [];
      for (const [queryKey, data] of queryClient.getQueriesData<ReviseData>({
        queryKey: keys.reviseAll,
      })) {
        if (!data) continue;
        const where = reviseItemWhere(data, item);
        if (where.missed || where.due || where.saved) restorations.push({ queryKey, where });
      }
      queryClient.setQueriesData<ReviseData>(
        { queryKey: keys.reviseAll },
        (data) => data && withoutReviseItem(data, item),
      );
      return { item, restorations };
    },
    onError: (_error, _item, context) => {
      onFailure();
      if (!context) return;
      for (const { queryKey, where } of context.restorations) {
        queryClient.setQueryData<ReviseData>(
          queryKey,
          (data) => data && withReviseItemRestored(data, context.item, where),
        );
      }
    },
    onSettled: () => {
      const othersPending = queryClient.isMutating({ mutationKey: keys.reviseRemovals }) > 1;
      if (!othersPending) void queryClient.invalidateQueries({ queryKey: keys.reviseAll });
    },
  });
}
