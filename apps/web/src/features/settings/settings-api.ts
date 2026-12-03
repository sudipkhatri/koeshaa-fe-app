"use client";

import type { components } from "@keoshaa/api-client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, PAGE_LIMIT, cursorPage, requireData } from "@/lib/pagination";

type Schemas = components["schemas"];
type Setting = Schemas["SettingRead"];

type SettingChange = Schemas["SettingChangeRead"];

const SETTINGS_STALE_MS = 60_000;

const settingKeys = {
  settings: ["admin", "settings"] as const,
  settingHistory: (key: string) => ["admin", "settings", key, "history"] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: settingKeys.settings,
    staleTime: SETTINGS_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/admin/settings");
      return requireData(data);
    },
  });
}

export function useUpdateSetting(key: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: number) => {
      const { data } = await api.PUT("/api/v1/admin/settings/{key}", {
        params: { path: { key } },
        body: { value },
      });
      return requireData(data);
    },
    onSuccess: (setting: Setting) => {
      queryClient.setQueryData<Setting[]>(settingKeys.settings, (current) =>
        current?.map((item) => (item.key === setting.key ? setting : item)),
      );
      void queryClient.invalidateQueries({ queryKey: settingKeys.settingHistory(setting.key) });
    },
  });
}

export function useSettingHistory(key: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: settingKeys.settingHistory(key),
    enabled,
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/admin/settings/{key}/history", {
        params: {
          path: { key },
          query: { limit: PAGE_LIMIT, ...(pageParam ? { cursor: pageParam } : {}) },
        },
      });
      return cursorPage<SettingChange>(data);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}
