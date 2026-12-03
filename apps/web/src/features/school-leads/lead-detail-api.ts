"use client";

import { normalisePhone } from "@keoshaa/core";
import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { leadKeys } from "./school-lead-api";
import { cursorPage, requireData } from "@/lib/pagination";

type Schemas = components["schemas"];
type SchoolLead = Schemas["SchoolLeadRead"];

export interface StaffChoice {
  id: string;
  name: string;
}

const STAFF_LIMIT = 100;
const STAFF_STALE_MS = 5 * 60_000;

export function useStaffChoices() {
  return useQuery({
    queryKey: ["admin", "staff", "choices"],
    staleTime: STAFF_STALE_MS,
    queryFn: async (): Promise<StaffChoice[]> => {
      const { data } = await api.GET("/api/v1/users", {
        params: { query: { account_kind: "staff", limit: STAFF_LIMIT } },
      });
      return cursorPage(data).items.map((user) => ({ id: user.id, name: user.name }));
    },
  });
}

/** Creates the school with `lead_id`, so the server links the lead and marks it won in one step. */
export function useCreateSchoolFromLead(lead: SchoolLead) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/organisations", {
        body: {
          name: lead.school_name,
          kind: "school",
          contact_phone: normalisePhone(lead.phone),
          vat_registered: false,
          lead_id: lead.id,
        },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "organisations"] });
      void queryClient.invalidateQueries({ queryKey: leadKeys.lead(lead.id) });
      void queryClient.invalidateQueries({ queryKey: ["admin", "school-leads"] });
    },
  });
}
