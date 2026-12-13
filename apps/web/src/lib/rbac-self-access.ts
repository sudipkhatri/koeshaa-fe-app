import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";

import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

export type UserAccessRead = components["schemas"]["UserAccessRead"];

export const RBAC_SELF_ACCESS_STALE_MS = 60_000;

/** Cache key for the signed-in user's RBAC access document (per shell). */
export function rbacSelfAccessQueryKey(shell: "admin" | "school", userId: string) {
  return [shell, "rbac", "self-access", userId] as const;
}

/**
 * `GET /api/v1/rbac/users/{user_id}` for the signed-in user.
 * Returns `null` when the caller lacks `rbac:read` (HTTP 403) so shells can
 * apply their own fallback (admin: leave UI open; school: role defaults).
 */
export async function fetchOwnRbacAccess(userId: string): Promise<UserAccessRead | null> {
  try {
    const { data } = await api.GET("/api/v1/rbac/users/{user_id}", {
      params: { path: { user_id: userId } },
    });
    return requireData(data);
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null;
    throw error;
  }
}
