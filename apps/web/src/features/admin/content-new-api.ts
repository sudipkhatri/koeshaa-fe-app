"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { requireData } from "./api";
import { contentKeys } from "./content-api";
import { closeReview, refreshOpenReviews } from "./content-reviews-api";

type Created = components["schemas"]["CreatedRead"];

export interface CreatedItem {
  created: Created;
  reviewClosed: boolean;
}

async function finish(body: { data: Created } | undefined): Promise<CreatedItem> {
  const created = requireData(body);
  if (created.signed_off) return { created, reviewClosed: true };
  try {
    await closeReview(created.review_id);
    return { created, reviewClosed: true };
  } catch {
    return { created, reviewClosed: false };
  }
}

function useSettleReview() {
  const queryClient = useQueryClient();
  return (result: CreatedItem) => {
    if (!result.reviewClosed) refreshOpenReviews(queryClient);
  };
}

export function useCreateChapter() {
  const queryClient = useQueryClient();
  const settle = useSettleReview();
  return useMutation({
    mutationFn: async (body: components["schemas"]["ChapterCreate"]) => {
      const { data } = await api.POST("/api/v1/content/chapters", { body });
      return finish(data);
    },
    onSuccess: (result, body) => {
      settle(result);
      void queryClient.invalidateQueries({ queryKey: contentKeys.releases(body.subject_id) });
    },
  });
}

export function useCreateTopic() {
  const settle = useSettleReview();
  return useMutation({
    mutationFn: async (body: components["schemas"]["TopicCreate"]) => {
      const { data } = await api.POST("/api/v1/content/topics", { body });
      return finish(data);
    },
    onSuccess: settle,
  });
}

export function useCreateIdea() {
  const settle = useSettleReview();
  return useMutation({
    mutationFn: async (body: components["schemas"]["ConceptCreate"]) => {
      const { data } = await api.POST("/api/v1/content/concepts", { body });
      return finish(data);
    },
    onSuccess: settle,
  });
}

export function useCreateQuestion() {
  const settle = useSettleReview();
  return useMutation({
    mutationFn: async (body: components["schemas"]["QuestionCreate"]) => {
      const { data } = await api.POST("/api/v1/content/questions", { body });
      return finish(data);
    },
    onSuccess: settle,
  });
}
