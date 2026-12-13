"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";

import { curriculumKeys } from "./curriculum-api";

type RestDayCreate = components["schemas"]["RestDayCreate"];
type FinalExamCreate = components["schemas"]["FinalExamCreate"];
type CatalogRestDay = components["schemas"]["CatalogRestDayRead"];

export const calendarKeys = {
  catalogRestDays: (yearId: string, gradeLevelId: string | null) =>
    ["catalog", "rest-days", yearId, gradeLevelId ?? "all"] as const,
};

export function useCatalogRestDays(yearId: string | null, gradeLevelId: string | null = null) {
  return useQuery({
    queryKey: calendarKeys.catalogRestDays(yearId ?? "", gradeLevelId),
    enabled: Boolean(yearId),
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<CatalogRestDay[]> => {
      const { data } = await api.GET("/api/v1/catalog/academic-years/{year_id}/rest-days", {
        params: {
          path: { year_id: yearId! },
          query: gradeLevelId ? { grade_level_id: gradeLevelId } : {},
        },
      });
      return requireData(data);
    },
  });
}

export function useCreateRestDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RestDayCreate) => {
      const { data } = await api.POST("/api/v1/curriculum/rest-days", { body });
      return requireData(data);
    },
    onSuccess: (_result, body) => {
      void queryClient.invalidateQueries({
        queryKey: ["catalog", "rest-days", body.academic_year_id],
      });
      void queryClient.invalidateQueries({ queryKey: curriculumKeys.years });
    },
  });
}

export function useDeleteRestDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (restDayId: string) => {
      await api.DELETE("/api/v1/curriculum/rest-days/{rest_day_id}", {
        params: { path: { rest_day_id: restDayId } },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalog", "rest-days"] });
    },
  });
}

export function useCreateFinalExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: FinalExamCreate) => {
      const { data } = await api.POST("/api/v1/curriculum/final-exams", { body });
      return requireData(data);
    },
    onSuccess: (_result, body) => {
      void queryClient.invalidateQueries({
        queryKey: ["catalog", "rest-days", body.academic_year_id],
      });
    },
  });
}

export function useDeleteFinalExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (examId: string) => {
      await api.DELETE("/api/v1/curriculum/final-exams/{exam_id}", {
        params: { path: { exam_id: examId } },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalog", "rest-days"] });
    },
  });
}
