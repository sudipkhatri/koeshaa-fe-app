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
import { LIST_STALE_MS, PAGE_LIMIT, cursorPage, requireData } from "@/lib/pagination";

import type { LeadUpdateValues } from "./lead-schemas";

type Schemas = components["schemas"];
type LeadStatus = Schemas["LeadStatus"];
type SchoolLead = Schemas["SchoolLeadRead"];

export const leadKeys = {
  leads: (status: LeadStatus | null) => ["admin", "school-leads", status] as const,
  page: (status: LeadStatus | null, limit: number, cursor: string | null) =>
    ["admin", "school-leads", "page", status, limit, cursor] as const,
  lead: (leadId: string) => ["admin", "school-lead", leadId] as const,
};

/** One page of school leads, for the paged table. */
export function useSchoolLeadsPage(
  status: LeadStatus | null,
  limit: number,
  cursor: string | null,
) {
  return useQuery({
    queryKey: leadKeys.page(status, limit, cursor),
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/admin/school-leads", {
        params: {
          query: {
            limit,
            ...(cursor ? { cursor } : {}),
            ...(status ? { status } : {}),
          },
        },
      });
      return cursorPage(data);
    },
  });
}

export function useSchoolLeads(status: LeadStatus | null) {
  return useInfiniteQuery({
    queryKey: leadKeys.leads(status),
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/admin/school-leads", {
        params: {
          query: {
            limit: PAGE_LIMIT,
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(status ? { status } : {}),
          },
        },
      });
      return cursorPage(data);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useSchoolLead(leadId: string, enabled: boolean) {
  return useQuery({
    queryKey: leadKeys.lead(leadId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/admin/school-leads/{lead_id}", {
        params: { path: { lead_id: leadId } },
      });
      return requireData(data);
    },
  });
}

type LeadChange = Partial<LeadUpdateValues>;

/** Only what changed: the server re-checks any assignee it is sent, even an unchanged one. */
export function leadUpdateBody(lead: SchoolLead, change: LeadChange): Schemas["SchoolLeadUpdate"] {
  const body: Schemas["SchoolLeadUpdate"] = {};
  if (change.status !== undefined && change.status !== lead.status) body.status = change.status;
  if (change.assigned_to !== undefined) {
    const assigned = change.assigned_to === "" ? null : change.assigned_to;
    if (assigned !== (lead.assigned_to ?? null)) body.assigned_to = assigned;
  }
  return body;
}

export function useUpdateSchoolLead(lead: SchoolLead) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: LeadChange) => {
      const { data } = await api.PATCH("/api/v1/admin/school-leads/{lead_id}", {
        params: { path: { lead_id: lead.id } },
        body: leadUpdateBody(lead, change),
      });
      return requireData(data);
    },
    onSuccess: (saved: SchoolLead) => {
      queryClient.setQueryData(leadKeys.lead(lead.id), saved);
      void queryClient.invalidateQueries({ queryKey: ["admin", "school-leads"] });
    },
  });
}
