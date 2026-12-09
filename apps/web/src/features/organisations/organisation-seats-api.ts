"use client";

import type { components } from "@keoshaa/api-client";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";

import { LIST_STALE_MS, PAGE_LIMIT, requireData } from "@/lib/pagination";
import { contractCreateBody, type ContractCreateValues } from "./organisation-schemas";
import { organisationKeys } from "./organisations-api";

type Contract = components["schemas"]["ContractRead"];
type SeatsSummary = components["schemas"]["SeatsSummary"];
type StudentRow = components["schemas"]["app__domains__school_students__schemas__StudentRow"];
type Pagination =
  components["schemas"]["CursorPagination"] | components["schemas"]["OffsetPagination"];

const STUDENT_PAGE = 50;

function nextCursor(pagination: Pagination | null | undefined): string | null {
  if (!pagination || !("next_cursor" in pagination)) return null;
  return pagination.next_cursor ?? null;
}

export const schoolSeatKeys = {
  seats: (organisationId: string) => [...organisationKeys.one(organisationId), "seats"] as const,
  contracts: (organisationId: string) =>
    [...organisationKeys.one(organisationId), "contracts"] as const,
  students: (organisationId: string, query: string) =>
    [...organisationKeys.one(organisationId), "students", query] as const,
};

export function useOrganisationSeats(organisationId: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolSeatKeys.seats(organisationId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<SeatsSummary> => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/seats", {
        params: { path: { organisation_id: organisationId } },
      });
      return requireData(data);
    },
  });
}

export function useOrganisationContracts(organisationId: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolSeatKeys.contracts(organisationId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<Contract[]> => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/contracts", {
        params: {
          path: { organisation_id: organisationId },
          query: { limit: PAGE_LIMIT },
        },
      });
      return requireData(data);
    },
  });
}

export function useRecordContract(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: ContractCreateValues) => {
      const { data } = await api.POST("/api/v1/organisations/{organisation_id}/contracts", {
        params: { path: { organisation_id: organisationId } },
        body: contractCreateBody(values),
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: schoolSeatKeys.seats(organisationId) });
      void queryClient.invalidateQueries({ queryKey: schoolSeatKeys.contracts(organisationId) });
      void queryClient.invalidateQueries({
        queryKey: [...organisationKeys.one(organisationId), "students"],
      });
    },
  });
}

export function useOrganisationStudents(organisationId: string, query: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: schoolSeatKeys.students(organisationId, query),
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

/** Prefer the contract for the seats summary year; otherwise the first listed. */
export function currentContract(
  contracts: Contract[] | undefined,
  academicYearId: string | null | undefined,
): Contract | null {
  if (!contracts?.length) return null;
  if (academicYearId) {
    const match = contracts.find((item) => item.academic_year_id === academicYearId);
    if (match) return match;
  }
  return contracts[0] ?? null;
}

export function flattenStudents(
  data: { pages: { students: StudentRow[] }[] } | undefined,
): StudentRow[] {
  return data?.pages.flatMap((page) => page.students) ?? [];
}
