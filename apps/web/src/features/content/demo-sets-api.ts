"use client";

import type { components } from "@keoshaa/api-client";
import { ApiError, ULID_PATTERN } from "@keoshaa/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";

export type DemoQuestion = components["schemas"]["DemoQuestionRead"];

export const DEMO_SET_MIN = 15;
export const DEMO_SET_MAX = 30;

export const demoQuestionIdSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(ULID_PATTERN, { error: "admin.invalidId" });

export const demoSetSchema = z
  .array(demoQuestionIdSchema)
  .min(DEMO_SET_MIN, { error: "admin.demoSetTooFew" })
  .max(DEMO_SET_MAX, { error: "admin.demoSetTooMany" })
  .refine((ids) => new Set(ids).size === ids.length, { error: "admin.demoSetDuplicate" });

export const demoSetKeys = {
  set: (gradeCode: string) => ["admin", "demo-sets", gradeCode] as const,
};

export function useDemoSet(gradeCode: string | null) {
  return useQuery({
    queryKey: demoSetKeys.set(gradeCode ?? ""),
    enabled: Boolean(gradeCode),
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<DemoQuestion[]> => {
      try {
        const { data } = await api.GET("/api/v1/catalog/grade-levels/{grade}/demo", {
          params: { path: { grade: gradeCode ?? "" } },
        });
        return requireData(data).questions;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return [];
        throw error;
      }
    },
  });
}

export function useReplaceDemoSet(gradeLevelId: string, gradeCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionIds: string[]) => {
      const { data } = await api.PUT("/api/v1/content/demo-sets/{grade_level_id}", {
        params: { path: { grade_level_id: gradeLevelId } },
        body: { question_ids: demoSetSchema.parse(questionIds) },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: demoSetKeys.set(gradeCode) });
    },
  });
}
