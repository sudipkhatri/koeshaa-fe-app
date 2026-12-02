"use client";

import type { components } from "@keoshaa/api-client";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { LIST_STALE_MS, requireData } from "@/features/admin/api";
import {
  schoolSeatKeys,
  useOrganisationContracts,
  useOrganisationSeats,
} from "@/features/admin/organisation-seats-api";
import { organisationKeys } from "@/features/admin/organisations-api";
import { api } from "@/lib/api";

import {
  studentCreateBody,
  studentPatchBody,
  type StudentCreateValues,
  type StudentPatchValues,
} from "./school-student-schemas";

type StudentRow = components["schemas"]["app__domains__school_students__schemas__StudentRow"];
type StudentDetail = components["schemas"]["StudentDetail"];
type StudentCreated = components["schemas"]["StudentCreated"];
type ProgressOverview = components["schemas"]["ProgressOverview"];
type ClassProgress = components["schemas"]["ClassProgress"];
type StudentProgress = components["schemas"]["StudentProgress"];
type Pagination =
  components["schemas"]["CursorPagination"] | components["schemas"]["OffsetPagination"] | null;

const STUDENT_PAGE = 50;

function nextCursor(pagination: Pagination | undefined): string | null {
  if (!pagination || !("next_cursor" in pagination)) return null;
  return pagination.next_cursor ?? null;
}

/** Progress and filtered student lists; seats/contracts share `schoolSeatKeys` with admin. */
export const schoolDataKeys = {
  seats: schoolSeatKeys.seats,
  contracts: schoolSeatKeys.contracts,
  students: (organisationId: string, query: string, gradeId: string, section: string) =>
    [...organisationKeys.one(organisationId), "students", query, gradeId, section] as const,
  student: (organisationId: string, userId: string) =>
    [...organisationKeys.one(organisationId), "student", userId] as const,
  studentProgress: (organisationId: string, userId: string) =>
    [...organisationKeys.one(organisationId), "student-progress", userId] as const,
  progress: (organisationId: string) =>
    [...organisationKeys.one(organisationId), "progress"] as const,
  classProgress: (
    organisationId: string,
    gradeId: string,
    section: string,
    limit: number,
    offset: number,
  ) =>
    [
      ...organisationKeys.one(organisationId),
      "class-progress",
      gradeId,
      section,
      limit,
      offset,
    ] as const,
};

export { useOrganisationContracts as useSchoolContracts, useOrganisationSeats as useSchoolSeats };

export function useSchoolStudents(
  organisationId: string,
  query: string,
  gradeId: string,
  section: string,
  enabled: boolean,
) {
  return useInfiniteQuery({
    queryKey: schoolDataKeys.students(organisationId, query, gradeId, section),
    enabled,
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/students", {
        params: {
          path: { organisation_id: organisationId },
          query: {
            limit: STUDENT_PAGE,
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(query ? { q: query } : {}),
            ...(gradeId ? { grade_level_id: gradeId } : {}),
            ...(section ? { section } : {}),
          },
        },
      });
      const list = requireData(data);
      return {
        students: list.students,
        seats: list.seats,
        nextCursor: nextCursor(data?.meta?.pagination),
      };
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function flattenSchoolStudents(
  data: { pages: { students: StudentRow[] }[] } | undefined,
): StudentRow[] {
  return data?.pages.flatMap((page) => page.students) ?? [];
}

export function useCreateSchoolStudent(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: StudentCreateValues): Promise<StudentCreated> => {
      const { data } = await api.POST("/api/v1/organisations/{organisation_id}/students", {
        params: { path: { organisation_id: organisationId } },
        body: studentCreateBody(values),
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...organisationKeys.one(organisationId), "students"],
      });
      void queryClient.invalidateQueries({ queryKey: schoolDataKeys.seats(organisationId) });
    },
  });
}

export function useSchoolStudent(organisationId: string, userId: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolDataKeys.student(organisationId, userId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<StudentDetail> => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/students/{user_id}", {
        params: { path: { organisation_id: organisationId, user_id: userId } },
      });
      return requireData(data);
    },
  });
}

export function useUpdateSchoolStudent(organisationId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      values,
      saved,
      clearStream,
    }: {
      values: StudentPatchValues;
      saved: StudentPatchValues;
      clearStream: boolean;
    }): Promise<StudentDetail> => {
      const { data } = await api.PATCH(
        "/api/v1/organisations/{organisation_id}/students/{user_id}",
        {
          params: { path: { organisation_id: organisationId, user_id: userId } },
          body: studentPatchBody(values, saved, { clearStream }),
        },
      );
      return requireData(data);
    },
    onSuccess: (student) => {
      queryClient.setQueryData(schoolDataKeys.student(organisationId, userId), student);
      const school = organisationKeys.one(organisationId);
      for (const key of [
        [...school, "students"],
        schoolDataKeys.studentProgress(organisationId, userId),
        schoolDataKeys.progress(organisationId),
        [...school, "class-progress"],
      ]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useRemoveSchoolStudent(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.POST(
        "/api/v1/organisations/{organisation_id}/students/{user_id}/remove",
        {
          params: { path: { organisation_id: organisationId, user_id: userId } },
        },
      );
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...organisationKeys.one(organisationId), "students"],
      });
      void queryClient.invalidateQueries({ queryKey: schoolDataKeys.seats(organisationId) });
      void queryClient.invalidateQueries({ queryKey: schoolDataKeys.progress(organisationId) });
    },
  });
}

export function useSchoolProgress(organisationId: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolDataKeys.progress(organisationId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<ProgressOverview> => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/progress", {
        params: { path: { organisation_id: organisationId } },
      });
      return requireData(data);
    },
  });
}

export function useSchoolClassProgress(
  organisationId: string,
  gradeId: string,
  section: string,
  limit: number,
  offset: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: schoolDataKeys.classProgress(organisationId, gradeId, section, limit, offset),
    enabled: enabled && gradeId !== "",
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ClassProgress> => {
      const { data } = await api.GET(
        "/api/v1/organisations/{organisation_id}/progress/classes/{grade_level_id}",
        {
          params: {
            path: { organisation_id: organisationId, grade_level_id: gradeId },
            query: {
              limit,
              offset,
              ...(section ? { section } : {}),
            },
          },
        },
      );
      return requireData(data);
    },
  });
}

export function useSchoolStudentProgress(
  organisationId: string,
  studentId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: schoolDataKeys.studentProgress(organisationId, studentId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<StudentProgress> => {
      const { data } = await api.GET(
        "/api/v1/organisations/{organisation_id}/progress/students/{student_id}",
        {
          params: { path: { organisation_id: organisationId, student_id: studentId } },
        },
      );
      return requireData(data);
    },
  });
}

export type {
  ClassProgress,
  ProgressOverview,
  StudentCreated,
  StudentDetail,
  StudentProgress,
  StudentRow,
};
