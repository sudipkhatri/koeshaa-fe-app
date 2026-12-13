"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { organisationKeys } from "@/features/organisations";
import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

import { schoolDataKeys } from "./school-students-api";

type AttachCandidate = components["schemas"]["AttachCandidate"];
type Attached = components["schemas"]["Attached"];

export function useLookupAttachCandidate(organisationId: string) {
  return useMutation({
    mutationFn: async (body: {
      name: string;
      date_of_birth: string;
      phone: string;
    }): Promise<AttachCandidate> => {
      const { data } = await api.POST(
        "/api/v1/organisations/{organisation_id}/students/attach/lookup",
        {
          params: { path: { organisation_id: organisationId } },
          body,
        },
      );
      return requireData(data);
    },
  });
}

export function useSendAttachCode(organisationId: string) {
  return useMutation({
    mutationFn: async (body: { candidate_id: string }) => {
      const { data } = await api.POST(
        "/api/v1/organisations/{organisation_id}/students/attach/codes",
        {
          params: { path: { organisation_id: organisationId } },
          body,
        },
      );
      return requireData(data);
    },
  });
}

export function useAttachStudent(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      candidate_id: string;
      code: string;
      section?: string | null;
    }): Promise<Attached> => {
      const { data } = await api.POST("/api/v1/organisations/{organisation_id}/students/attach", {
        params: { path: { organisation_id: organisationId } },
        body,
      });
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
