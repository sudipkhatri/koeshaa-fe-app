"use client";

import type { components } from "@keoshaa/api-client";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  callerHasPermission,
  type GrantedPermissionSet,
  type RbacPermission,
} from "@/lib/permissions";
import {
  fetchOwnRbacAccess,
  RBAC_SELF_ACCESS_STALE_MS,
  rbacSelfAccessQueryKey,
} from "@/lib/rbac-self-access";

import {
  mergePlatformAndOrganisationPermissions,
  permissionsForSchoolRole,
  SCHOOL_NAV_PERMISSIONS,
  type SchoolNavHref,
} from "./school-capabilities";
import { useMe, useMySchools } from "./school-api";

type SchoolMembership = components["schemas"]["MySchoolRead"];

export type SchoolCapabilities = {
  isReady: boolean;
  grantedPermissions: GrantedPermissionSet | undefined;
  hasPermission: (permission: RbacPermission) => boolean;
  canOpenNavItem: (href: SchoolNavHref) => boolean;
  membership: SchoolMembership | undefined;
  isError: boolean;
  refetch: () => void;
};

/**
 * Effective permissions for the signed-in user in one school.
 * Prefer `GET /rbac/users/{me}`; on 403 (no `rbac:read`) fall back to the
 * membership role's default grants from the backend system roles.
 */
export function useSchoolCapabilities(organisationId: string): SchoolCapabilities {
  const meQuery = useMe();
  const schoolsQuery = useMySchools();
  const userId = meQuery.data?.user.id;
  const membership = schoolsQuery.data?.find((school) => school.organisation_id === organisationId);

  const accessQuery = useQuery({
    queryKey: rbacSelfAccessQueryKey("school", userId ?? ""),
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

  const grantedPermissions = useMemo((): GrantedPermissionSet | undefined => {
    if (!membership) return undefined;
    if (accessQuery.isPending || meQuery.isPending || schoolsQuery.isPending) return undefined;
    if (accessQuery.isError || accessQuery.data === null || accessQuery.data === undefined) {
      return permissionsForSchoolRole(membership.role);
    }
    return mergePlatformAndOrganisationPermissions(
      accessQuery.data.effective_platform,
      accessQuery.data.effective_by_organisation,
      organisationId,
    );
  }, [
    membership,
    accessQuery.isPending,
    accessQuery.isError,
    accessQuery.data,
    meQuery.isPending,
    schoolsQuery.isPending,
    organisationId,
  ]);

  const isReady = grantedPermissions !== undefined;

  const hasPermission = (permission: RbacPermission) =>
    callerHasPermission(grantedPermissions ?? null, permission, "deny");

  const canOpenNavItem = (href: SchoolNavHref) => hasPermission(SCHOOL_NAV_PERMISSIONS[href]);

  return {
    isReady,
    grantedPermissions,
    hasPermission,
    canOpenNavItem,
    membership,
    isError: accessQuery.isError && !membership,
    refetch: () => void accessQuery.refetch(),
  };
}
