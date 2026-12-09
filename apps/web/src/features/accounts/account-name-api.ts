"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

const NAME_STALE_MS = 5 * 60_000;

export function useAccountName(userId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "account", userId, "name"],
    enabled: enabled && userId !== null,
    staleTime: NAME_STALE_MS,
    retry: false,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/users/{user_id}", {
        params: { path: { user_id: userId ?? "" } },
      });
      return requireData(data).name;
    },
  });
}
