"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

type VisibilitySet = components["schemas"]["VisibilitySet"];
type ReorderRequest = components["schemas"]["ReorderRequest"];

export function useSetActivityVisibility(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: VisibilitySet) => {
      const { data } = await api.PUT("/api/v1/activities/{activity_id}/visibility", {
        params: { path: { activity_id: activityId } },
        body,
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "activities"] });
    },
  });
}

export function useArchiveActivity(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/activities/{activity_id}/archive", {
        params: { path: { activity_id: activityId } },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "activities"] });
    },
  });
}

export function useUnarchiveActivity(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/activities/{activity_id}/unarchive", {
        params: { path: { activity_id: activityId } },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "activities"] });
    },
  });
}

export function useReorderSection(sectionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: ReorderRequest) => {
      await api.PUT("/api/v1/activities/sections/{section_id}/order", {
        params: { path: { section_id: sectionId } },
        body,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "activities"] });
    },
  });
}
