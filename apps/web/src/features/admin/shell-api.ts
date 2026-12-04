"use client";

import { ApiError } from "@keoshaa/core";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { requireData } from "@/lib/pagination";

const ROLE_STALE_MS = 5 * 60_000;

/**
 * The first platform role of a user, for the account row (null when the user has none). The
 * lookup needs `rbac:read`, which the client cannot see; a 403 counts as "no role to show" and
 * is not asked again until access changes (role mutations invalidate `["admin", "access"]`).
 */
export function usePrimaryRole(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin", "access", userId],
    enabled: Boolean(userId),
    staleTime: (query) => (query.state.data === null ? Infinity : ROLE_STALE_MS),
    retry: false,
    queryFn: async (): Promise<string | null> => {
      try {
        const { data } = await api.GET("/api/v1/rbac/users/{user_id}", {
          params: { path: { user_id: userId ?? "" } },
        });
        const access = requireData(data);
        return (
          access.roles.find((role) => role.scope_id === null)?.role ?? access.roles[0]?.role ?? null
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) return null;
        throw error;
      }
    },
  });
}

/** "super_admin" → "Super admin". */
export function roleLabel(role: string): string {
  const words = role.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toLocaleUpperCase() + words.slice(1);
}
