/**
 * Admin console capability map. Permission names match keoshaa-be RBAC
 * (`docs/reference/rbac.md` / system_roles.py).
 *
 * School portal has its own catalogue (`SCHOOL_PERM`); do not share maps —
 * the shells authorise different areas.
 */

import type { RbacPermission } from "@/lib/permissions";

import type { AdminHref } from "./nav-items";

export const ADMIN_PERM = {
  usersRead: "users:read",
  rbacRead: "rbac:read",
  curriculumRead: "curriculum:read",
  curriculumManage: "curriculum:manage",
  contentRead: "content:read",
  contentManage: "content:manage",
  contentReview: "content:review",
  contentPublish: "content:publish",
  enrollmentRead: "enrollment:read_changes",
  enrollmentApprove: "enrollment:approve_change",
  schoolLeads: "school_leads:manage",
  organisationsRead: "organisations:read",
  organisationsManage: "organisations:manage",
  settingsRead: "settings:read",
  settingsManage: "settings:manage",
  notificationsManage: "notifications:manage",
  siteManage: "site:manage",
  driveRead: "drive:read",
  driveWrite: "drive:write",
} as const satisfies Record<string, RbacPermission>;

/**
 * Permissions required to show a nav link (and open that area).
 * Content also needs curriculum years (the screen loads academic years first).
 */
export const ADMIN_NAV_PERMISSIONS: Readonly<Record<AdminHref, readonly RbacPermission[]>> = {
  "/admin": [],
  "/admin/accounts": [ADMIN_PERM.usersRead],
  "/admin/roles": [ADMIN_PERM.rbacRead],
  "/admin/curriculum": [ADMIN_PERM.curriculumRead],
  "/admin/curriculum/grades": [ADMIN_PERM.curriculumRead],
  "/admin/curriculum/streams": [ADMIN_PERM.curriculumRead],
  "/admin/subjects": [ADMIN_PERM.curriculumRead],
  "/admin/pools": [ADMIN_PERM.contentRead, ADMIN_PERM.curriculumRead],
  "/admin/content": [ADMIN_PERM.contentRead, ADMIN_PERM.curriculumRead],
  "/admin/releases": [ADMIN_PERM.contentRead],
  "/admin/change-requests": [ADMIN_PERM.enrollmentRead],
  "/admin/school-leads": [ADMIN_PERM.schoolLeads],
  "/admin/organisations": [ADMIN_PERM.organisationsRead],
  "/admin/settings": [ADMIN_PERM.settingsRead],
  "/admin/webhooks": [ADMIN_PERM.notificationsManage],
  "/admin/deliveries": [ADMIN_PERM.notificationsManage],
  "/admin/site-pages": [ADMIN_PERM.siteManage],
  "/admin/drive": [ADMIN_PERM.driveRead],
};

/** Permissions that open a path under `/admin/…` (empty = always open once signed in). */
export function permissionsForAdminPath(pathname: string): readonly RbacPermission[] {
  if (pathname === "/admin" || pathname === "/admin/") return ADMIN_NAV_PERMISSIONS["/admin"];
  if (pathname.startsWith("/admin/account")) return ADMIN_NAV_PERMISSIONS["/admin"];
  if (pathname.startsWith("/admin/accounts") || pathname.startsWith("/admin/access")) {
    return ADMIN_NAV_PERMISSIONS["/admin/accounts"];
  }
  if (pathname.startsWith("/admin/roles")) return ADMIN_NAV_PERMISSIONS["/admin/roles"];
  if (pathname.startsWith("/admin/curriculum") || pathname.startsWith("/admin/pools")) {
    return ADMIN_NAV_PERMISSIONS["/admin/curriculum"];
  }
  if (pathname.startsWith("/admin/content")) return ADMIN_NAV_PERMISSIONS["/admin/content"];
  if (pathname.startsWith("/admin/releases")) return ADMIN_NAV_PERMISSIONS["/admin/releases"];
  if (pathname.startsWith("/admin/change-requests") || pathname.startsWith("/admin/duplicates")) {
    return pathname.startsWith("/admin/duplicates")
      ? [ADMIN_PERM.usersRead]
      : ADMIN_NAV_PERMISSIONS["/admin/change-requests"];
  }
  if (pathname.startsWith("/admin/school-leads"))
    return ADMIN_NAV_PERMISSIONS["/admin/school-leads"];
  if (pathname.startsWith("/admin/organisations")) {
    return ADMIN_NAV_PERMISSIONS["/admin/organisations"];
  }
  if (pathname.startsWith("/admin/settings")) return ADMIN_NAV_PERMISSIONS["/admin/settings"];
  if (pathname.startsWith("/admin/webhooks")) return ADMIN_NAV_PERMISSIONS["/admin/webhooks"];
  if (pathname.startsWith("/admin/deliveries")) return ADMIN_NAV_PERMISSIONS["/admin/deliveries"];
  if (pathname.startsWith("/admin/site-pages")) return ADMIN_NAV_PERMISSIONS["/admin/site-pages"];
  if (pathname.startsWith("/admin/drive")) return ADMIN_NAV_PERMISSIONS["/admin/drive"];
  return ADMIN_NAV_PERMISSIONS["/admin"];
}
