"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";

/** How many enrolment change requests are waiting for a decision. */
export function useSubmittedRequestCount() {
  return useQuery({
    queryKey: ["admin", "change-requests", "submitted", "count"],
    staleTime: LIST_STALE_MS,
    retry: false,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/enrollment/change-requests", {
        params: { query: { status: "submitted", limit: 1, offset: 0 } },
      });
      const body = requireData(data ? { data } : undefined);
      const pagination = body.meta?.pagination;
      if (pagination && "total" in pagination) return pagination.total;
      return body.data.length;
    },
  });
}
