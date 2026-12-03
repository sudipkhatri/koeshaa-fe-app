"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { LIST_STALE_MS, requireData } from "@/lib/pagination";
import type {
  GradeUpdateValues,
  GradeValues,
  StreamUpdateValues,
  StreamValues,
  YearValues,
} from "./curriculum-schemas";

type Year = components["schemas"]["AcademicYearRead"];
type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

const CATALOG_STALE_MS = 60_000;

export const curriculumKeys = {
  years: ["admin", "curriculum", "years"] as const,
  grades: (includeRetired: boolean) => ["admin", "curriculum", "grades", includeRetired] as const,
  streams: (includeRetired: boolean) => ["admin", "curriculum", "streams", includeRetired] as const,
};

export type YearPlace = "current" | "next" | "past";

/** Current comes from the API. Next and Past are worked out from the dates. */
export function yearPlace(year: Pick<Year, "is_current" | "ends_on">, today: string): YearPlace {
  if (year.is_current) return "current";
  if (year.ends_on < today) return "past";
  return "next";
}

export function orderedYears(years: Year[]): Year[] {
  return [...years].sort((left, right) => {
    if (left.is_current !== right.is_current) return left.is_current ? -1 : 1;
    return right.starts_on.localeCompare(left.starts_on);
  });
}

function refreshYears(queryClient: ReturnType<typeof useQueryClient>) {
  return () => {
    void queryClient.invalidateQueries({ queryKey: curriculumKeys.years });
  };
}

function refreshGrades(queryClient: ReturnType<typeof useQueryClient>) {
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum", "grades"] });
  };
}

function refreshStreams(queryClient: ReturnType<typeof useQueryClient>) {
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum", "streams"] });
  };
}

export function useAcademicYears() {
  return useQuery({
    queryKey: curriculumKeys.years,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<Year[]> => {
      const { data } = await api.GET("/api/v1/curriculum/academic-years");
      return requireData(data);
    },
  });
}

/** Pickers hide retired grades. Pass true only when the curriculum table asks to show them. */
export function useGradeLevels(includeRetired = false) {
  return useQuery({
    queryKey: curriculumKeys.grades(includeRetired),
    staleTime: CATALOG_STALE_MS,
    queryFn: async (): Promise<Grade[]> => {
      const { data } = await api.GET("/api/v1/curriculum/grade-levels", {
        params: { query: { include_retired: includeRetired } },
      });
      return requireData(data);
    },
  });
}

export function useStreams(includeRetired = false) {
  return useQuery({
    queryKey: curriculumKeys.streams(includeRetired),
    staleTime: CATALOG_STALE_MS,
    queryFn: async (): Promise<Stream[]> => {
      const { data } = await api.GET("/api/v1/curriculum/streams", {
        params: { query: { include_retired: includeRetired } },
      });
      return requireData(data);
    },
  });
}

export function useCreateYear() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: YearValues) => {
      const { data } = await api.POST("/api/v1/curriculum/academic-years", {
        body: {
          label: values.label.trim(),
          starts_on: values.startsOn,
          ends_on: values.endsOn,
          is_current: false,
        },
      });
      return requireData(data);
    },
    onSuccess: refreshYears(queryClient),
  });
}

export function useUpdateYear(yearId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: YearValues) => {
      const { data } = await api.PATCH("/api/v1/curriculum/academic-years/{year_id}", {
        params: { path: { year_id: yearId } },
        body: {
          label: values.label.trim(),
          starts_on: values.startsOn,
          ends_on: values.endsOn,
        },
      });
      return requireData(data);
    },
    onSuccess: refreshYears(queryClient),
  });
}

export function useMakeCurrentYear() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (yearId: string) => {
      const { data } = await api.POST("/api/v1/curriculum/academic-years/{year_id}/current", {
        params: { path: { year_id: yearId } },
      });
      return requireData(data);
    },
    onSuccess: refreshYears(queryClient),
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: GradeValues): Promise<Grade> => {
      const { data } = await api.POST("/api/v1/curriculum/grade-levels", {
        body: {
          code: values.code.trim().toLowerCase(),
          name: values.name.trim(),
          sort_order: Number(values.order),
          has_streams: values.hasStreams,
          final_exam_name: values.finalExamName.trim(),
        },
      });
      return requireData(data);
    },
    onSuccess: refreshGrades(queryClient),
  });
}

export function useUpdateGrade(gradeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: GradeUpdateValues): Promise<Grade> => {
      const exam = values.finalExamName.trim();
      const { data } = await api.PATCH("/api/v1/curriculum/grade-levels/{grade_level_id}", {
        params: { path: { grade_level_id: gradeId } },
        body: {
          name: values.name.trim(),
          sort_order: Number(values.order),
          has_streams: values.hasStreams,
          final_exam_name: exam.length > 0 ? exam : null,
        },
      });
      return requireData(data);
    },
    onSuccess: refreshGrades(queryClient),
  });
}

export function useRetireGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gradeId: string): Promise<Grade> => {
      const { data } = await api.POST("/api/v1/curriculum/grade-levels/{grade_level_id}/retire", {
        params: { path: { grade_level_id: gradeId } },
      });
      return requireData(data);
    },
    onSuccess: refreshGrades(queryClient),
  });
}

export function useRestoreGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gradeId: string): Promise<Grade> => {
      const { data } = await api.POST("/api/v1/curriculum/grade-levels/{grade_level_id}/restore", {
        params: { path: { grade_level_id: gradeId } },
      });
      return requireData(data);
    },
    onSuccess: refreshGrades(queryClient),
  });
}

export function useDeleteGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gradeId: string): Promise<void> => {
      await api.DELETE("/api/v1/curriculum/grade-levels/{grade_level_id}", {
        params: { path: { grade_level_id: gradeId } },
      });
    },
    onSuccess: refreshGrades(queryClient),
  });
}

export function useCreateStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: StreamValues): Promise<Stream> => {
      const { data } = await api.POST("/api/v1/curriculum/streams", {
        body: {
          code: values.code.trim().toLowerCase(),
          name: values.name.trim(),
        },
      });
      return requireData(data);
    },
    onSuccess: refreshStreams(queryClient),
  });
}

export function useUpdateStream(streamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: StreamUpdateValues): Promise<Stream> => {
      const { data } = await api.PATCH("/api/v1/curriculum/streams/{stream_id}", {
        params: { path: { stream_id: streamId } },
        body: { name: values.name.trim() },
      });
      return requireData(data);
    },
    onSuccess: refreshStreams(queryClient),
  });
}

export function useRetireStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (streamId: string): Promise<Stream> => {
      const { data } = await api.POST("/api/v1/curriculum/streams/{stream_id}/retire", {
        params: { path: { stream_id: streamId } },
      });
      return requireData(data);
    },
    onSuccess: refreshStreams(queryClient),
  });
}

export function useRestoreStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (streamId: string): Promise<Stream> => {
      const { data } = await api.POST("/api/v1/curriculum/streams/{stream_id}/restore", {
        params: { path: { stream_id: streamId } },
      });
      return requireData(data);
    },
    onSuccess: refreshStreams(queryClient),
  });
}

export function useDeleteStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (streamId: string): Promise<void> => {
      await api.DELETE("/api/v1/curriculum/streams/{stream_id}", {
        params: { path: { stream_id: streamId } },
      });
    },
    onSuccess: refreshStreams(queryClient),
  });
}
