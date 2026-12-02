"use client";

import type { components } from "@keoshaa/api-client";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { cursorPage, requireData } from "@/features/admin/api";
import { api } from "@/lib/api";

export type Notification = components["schemas"]["NotificationRead"];
export type KindPreferences = components["schemas"]["KindPreferences"];
export type PreferenceChange = components["schemas"]["PreferenceChange"];
export type Channel = components["schemas"]["Channel"];
export type Mode = components["schemas"]["Mode"];

const LIST_STALE_MS = 15_000;

export const notificationKeys = {
  all: ["me", "notifications"] as const,
  page: (unread: boolean, limit: number, cursor: string | null) =>
    ["me", "notifications", "page", unread, limit, cursor] as const,
  unread: ["me", "notifications", "unread"] as const,
  preferences: ["me", "notifications", "preferences"] as const,
};

export function refreshNotifications(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    queryKey: notificationKeys.all,
    predicate: (query) => query.queryKey[2] !== "preferences",
  });
}

export function useNotificationsPage(unread: boolean, limit: number, cursor: string | null) {
  return useQuery({
    queryKey: notificationKeys.page(unread, limit, cursor),
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/notifications", {
        params: { query: { limit, ...(unread ? { unread } : {}), ...(cursor ? { cursor } : {}) } },
      });
      return cursorPage<Notification>(data);
    },
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread,
    staleTime: 0,
    queryFn: async (): Promise<number> => {
      const { data } = await api.GET("/api/v1/notifications/unread-count");
      return requireData(data).unread;
    },
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { data } = await api.POST("/api/v1/notifications/{notification_id}/read", {
        params: { path: { notification_id: notificationId } },
      });
      return requireData(data);
    },
    onSuccess: () => refreshNotifications(queryClient),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/notifications/read-all");
      return requireData(data);
    },
    onSuccess: () => refreshNotifications(queryClient),
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences,
    staleTime: 60_000,
    queryFn: async (): Promise<KindPreferences[]> => {
      const { data } = await api.GET("/api/v1/notifications/preferences");
      return requireData(data);
    },
  });
}

export function useSavePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: PreferenceChange[]): Promise<KindPreferences[]> => {
      const { data } = await api.PUT("/api/v1/notifications/preferences", { body: { changes } });
      return requireData(data);
    },
    onSuccess: (saved) => queryClient.setQueryData(notificationKeys.preferences, saved),
  });
}
