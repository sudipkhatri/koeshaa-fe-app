"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  callerHasEveryPermission,
  callerHasPermission,
  type GrantedPermissionSet,
  type RbacPermission,
  type WhenGrantsUnknown,
} from "@/lib/permissions";
import {
  fetchOwnRbacAccess,
  RBAC_SELF_ACCESS_STALE_MS,
  rbacSelfAccessQueryKey,
} from "@/lib/rbac-self-access";

import { useAccount } from "./account-api";
import { ADMIN_NAV_PERMISSIONS } from "./admin-capabilities";
import type { AdminHref } from "./nav-items";

export type AdminCapabilities = {
  /** True once `/me` and the RBAC self-access attempt have finished. */
  isReady: boolean;
  /** True when `/me` says this session is a school member, not platform staff. */
  isSchoolAccount: boolean;
  /**
   * True when `effective_platform` was loaded, or when a school member could
   * not load it (treated as no platform grants). When false, staff nav and
   * actions stay visible so roles like content_manager still work.
   */
  platformGrantsAreKnown: boolean;
  hasPermission: (permission: RbacPermission) => boolean;
  hasEveryPermission: (permissions: readonly RbacPermission[]) => boolean;
  canOpenNavItem: (href: AdminHref) => boolean;
};

type PlatformGrantState =
  | { isReady: false; platformGrantsAreKnown: false; grantedPermissions: null }
  | { isReady: true; platformGrantsAreKnown: false; grantedPermissions: null }
  | {
      isReady: true;
      platformGrantsAreKnown: true;
      grantedPermissions: GrantedPermissionSet;
    };

/**
 * Platform permissions for the signed-in user on the admin console.
 * Prefer `GET /rbac/users/{me}` → `effective_platform`.
 * Staff without `rbac:read` keep an unknown grant set (nav stays available).
 * School members without that read are treated as having no platform grants,
 * so admin nav and actions stay hidden.
 */
export function useAdminCapabilities(): AdminCapabilities {
  const account = useAccount();
  const userId = account.data?.user.id;
  const isSchoolAccount = account.data?.user.account_kind === "member";

  const accessQuery = useQuery({
    queryKey: rbacSelfAccessQueryKey("admin", userId ?? ""),
    enabled: Boolean(userId),
    staleTime: RBAC_SELF_ACCESS_STALE_MS,
    retry: false,
    queryFn: () => {
      if (!userId) {
        throw new Error("RBAC self-access query ran without a signed-in user id");
      }
      return fetchOwnRbacAccess(userId);
    },
  });

  const grantState = useMemo((): PlatformGrantState => {
    if (account.isPending || (userId && accessQuery.isPending)) {
      return { isReady: false, platformGrantsAreKnown: false, grantedPermissions: null };
    }
    if (accessQuery.data) {
      return {
        isReady: true,
        platformGrantsAreKnown: true,
        grantedPermissions: new Set(accessQuery.data.effective_platform),
      };
    }
    if (isSchoolAccount) {
      return {
        isReady: true,
        platformGrantsAreKnown: true,
        grantedPermissions: new Set(),
      };
    }
    return { isReady: true, platformGrantsAreKnown: false, grantedPermissions: null };
  }, [account.isPending, userId, isSchoolAccount, accessQuery.isPending, accessQuery.data]);

  const whenGrantsUnknown: WhenGrantsUnknown = isSchoolAccount ? "deny" : "allow";

  const hasPermission = (permission: RbacPermission) =>
    callerHasPermission(grantState.grantedPermissions, permission, whenGrantsUnknown);

  const hasEveryPermission = (permissions: readonly RbacPermission[]) =>
    callerHasEveryPermission(grantState.grantedPermissions, permissions, whenGrantsUnknown);

  const canOpenNavItem = (href: AdminHref) => hasEveryPermission(ADMIN_NAV_PERMISSIONS[href]);

  return {
    isReady: grantState.isReady,
    isSchoolAccount,
    platformGrantsAreKnown: grantState.platformGrantsAreKnown,
    hasPermission,
    hasEveryPermission,
    canOpenNavItem,
  };
}
