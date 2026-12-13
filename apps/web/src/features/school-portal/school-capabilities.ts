/**
 * School portal capability map. Permission names match the backend RBAC catalogue
 * (`keoshaa-be` docs/reference/rbac.md and system_roles.py).
 *
 * Admin has its own catalogue (`ADMIN_PERM`); maps are not shared across shells.
 */

import type { RbacPermission } from "@/lib/permissions";

export type SchoolNavHref =
  "" | "/students" | "/import" | "/progress" | "/change-requests" | "/people" | "/details";

/** Default org-scoped grants for system roles when `GET /rbac/users/{me}` is forbidden. */
export const SCHOOL_ROLE_DEFAULT_PERMISSIONS: Readonly<Record<string, readonly RbacPermission[]>> =
  {
    school_admin: [
      "organisations:read",
      "organisations:manage_staff",
      "school_students:read",
      "school_students:manage",
      "notifications:read",
    ],
    school_staff: ["organisations:read", "school_students:read", "notifications:read"],
  };

/** Nav item → permission required to see the link (and open the route). */
export const SCHOOL_NAV_PERMISSIONS: Readonly<Record<SchoolNavHref, RbacPermission>> = {
  "": "organisations:read",
  "/students": "school_students:read",
  "/import": "school_students:manage",
  "/progress": "school_students:read",
  "/change-requests": "school_students:read",
  "/people": "organisations:read",
  "/details": "organisations:read",
};

export const SCHOOL_PERM = {
  orgRead: "organisations:read",
  orgManage: "organisations:manage",
  manageStaff: "organisations:manage_staff",
  studentsRead: "school_students:read",
  studentsManage: "school_students:manage",
  documentsCreate: "documents:create",
} as const satisfies Record<string, RbacPermission>;

export function permissionsForSchoolRole(role: string): ReadonlySet<RbacPermission> {
  const listed = SCHOOL_ROLE_DEFAULT_PERMISSIONS[role];
  return new Set(listed ?? []);
}

/** Platform grants apply in every org; org grants only for that organisation. */
export function mergePlatformAndOrganisationPermissions(
  platformPermissions: readonly RbacPermission[],
  permissionsByOrganisation: Readonly<Record<string, readonly RbacPermission[]>>,
  organisationId: string,
): ReadonlySet<RbacPermission> {
  const merged = new Set<RbacPermission>(platformPermissions);
  for (const permission of permissionsByOrganisation[organisationId] ?? []) {
    merged.add(permission);
  }
  return merged;
}

/**
 * Permission that opens a path under `/school/{organisationId}/…`.
 * `null` means the route is not offered (e.g. school Drive).
 */
export function permissionForSchoolPath(
  pathname: string,
  organisationId: string,
): RbacPermission | null {
  const base = `/school/${organisationId}`;
  if (pathname === base || pathname === `${base}/`) return SCHOOL_NAV_PERMISSIONS[""];
  if (pathname.startsWith(`${base}/account`)) return SCHOOL_NAV_PERMISSIONS[""];
  if (pathname.startsWith(`${base}/drive`)) return null;
  if (pathname.startsWith(`${base}/students`)) return SCHOOL_NAV_PERMISSIONS["/students"];
  if (pathname.startsWith(`${base}/import`)) return SCHOOL_NAV_PERMISSIONS["/import"];
  if (pathname.startsWith(`${base}/progress`)) return SCHOOL_NAV_PERMISSIONS["/progress"];
  if (pathname.startsWith(`${base}/change-requests`)) {
    return SCHOOL_NAV_PERMISSIONS["/change-requests"];
  }
  if (pathname.startsWith(`${base}/people`)) return SCHOOL_NAV_PERMISSIONS["/people"];
  if (pathname.startsWith(`${base}/details`)) return SCHOOL_NAV_PERMISSIONS["/details"];
  return SCHOOL_NAV_PERMISSIONS[""];
}
