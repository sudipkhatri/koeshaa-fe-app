"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { LIST_STALE_MS } from "./api";
import { readPage } from "./content-api";

type Review = components["schemas"]["ReviewRead"];

export interface ReviewPage {
  items: Review[];
  total: number;
}

/** Only `draft` is a confirmed review status; a submitted-but-undecided review is not listed. */
const OPEN_STATUS = "draft";

export const reviewKeys = {
  all: ["admin", "content", "reviews"] as const,
  open: (limit: number, offset: number) =>
    ["admin", "content", "reviews", OPEN_STATUS, limit, offset] as const,
};

/** Review happens off the platform, so the uploader closes their own review on save. */
export async function closeReview(reviewId: string): Promise<void> {
  await api.POST("/api/v1/content/reviews/{review_id}/submit", {
    params: { path: { review_id: reviewId } },
  });
  await api.POST("/api/v1/content/reviews/{review_id}/decision", {
    params: { path: { review_id: reviewId } },
    body: { decision: "approved" },
  });
}

export function refreshOpenReviews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: reviewKeys.all });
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

export function useCloseReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: closeReview,
    onSettled: () => refreshOpenReviews(queryClient),
  });
}

export type { Review };
