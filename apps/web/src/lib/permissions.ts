/**
 * Shared RBAC permission matching for admin and school shells.
 * Each shell keeps its own permission catalogues; only matching is shared.
 */

/** Backend permission string (`area:action`, `area:*`, or `*`). */
export type RbacPermission = string;

export type GrantedPermissionSet = ReadonlySet<RbacPermission>;

/**
 * What to do when the UI could not load effective grants (e.g. no `rbac:read`).
 * Admin: `allow` so roles like content_manager still reach their screens.
 * School: always resolves via role fallback, so callers use `deny` until ready.
 */
export type WhenGrantsUnknown = "allow" | "deny";

/** Whether a granted set covers one required permission (`*`, `area:*`, or exact). */
export function permissionIsGranted(
  grantedPermissions: GrantedPermissionSet,
  requiredPermission: RbacPermission,
): boolean {
  if (grantedPermissions.has("*") || grantedPermissions.has(requiredPermission)) return true;
  const colon = requiredPermission.indexOf(":");
  if (colon === -1) return false;
  return grantedPermissions.has(`${requiredPermission.slice(0, colon)}:*`);
}

export function allPermissionsAreGranted(
  grantedPermissions: GrantedPermissionSet,
  requiredPermissions: readonly RbacPermission[],
): boolean {
  return requiredPermissions.every((permission) =>
    permissionIsGranted(grantedPermissions, permission),
  );
}

/**
 * Action / nav check against a resolved grant set, or an unknown-grants policy.
 * Pass `null` for grantedPermissions when self-access could not be loaded.
 */
export function callerHasPermission(
  grantedPermissions: GrantedPermissionSet | null,
  requiredPermission: RbacPermission,
  whenGrantsUnknown: WhenGrantsUnknown,
): boolean {
  if (grantedPermissions === null) return whenGrantsUnknown === "allow";
  return permissionIsGranted(grantedPermissions, requiredPermission);
}

export function callerHasEveryPermission(
  grantedPermissions: GrantedPermissionSet | null,
  requiredPermissions: readonly RbacPermission[],
  whenGrantsUnknown: WhenGrantsUnknown,
): boolean {
  if (requiredPermissions.length === 0) return true;
  if (grantedPermissions === null) return whenGrantsUnknown === "allow";
  return allPermissionsAreGranted(grantedPermissions, requiredPermissions);
}
