"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { LIST_STALE_MS } from "@/lib/pagination";
import { readPage } from "./content-api";

type Review = components["schemas"]["ReviewRead"];

export interface ReviewPage {
  items: Review[];
  total: number;
}

/** Sent for review without a sign-off; only someone other than the uploader may decide. */
const OPEN_STATUS = "in_review";

export const reviewKeys = {
  all: ["admin", "content", "reviews"] as const,
  open: (limit: number, offset: number) =>
    ["admin", "content", "reviews", OPEN_STATUS, limit, offset] as const,
};

function refreshOpenReviews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: reviewKeys.all });
  void queryClient.invalidateQueries({ queryKey: ["admin", "content", "releases"] });
}

export function useOpenReviews(limit: number, offset: number) {
  return useQuery({
    queryKey: reviewKeys.open(limit, offset),
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<ReviewPage> => {
      const { data } = await api.GET("/api/v1/content/reviews", {
        params: { query: { status: OPEN_STATUS, limit, offset } },
      });
      return readPage<Review>(data);
    },
  });
}

export function useApproveReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reviewId: string) => {
      await api.POST("/api/v1/content/reviews/{review_id}/decision", {
        params: { path: { review_id: reviewId } },
        body: { decision: "approved" },
      });
    },
    onSettled: () => refreshOpenReviews(queryClient),
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reviewId: string) => {
      const { data } = await api.POST("/api/v1/content/reviews/{review_id}/submit", {
        params: { path: { review_id: reviewId } },
      });
      return data;
    },
    onSettled: () => refreshOpenReviews(queryClient),
  });
}

export type { Review };
