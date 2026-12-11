import type { components } from "@keoshaa/api-client";

type Permission = components["schemas"]["PermissionRead"];

export interface PermissionArea {
  key: string;
  items: { permission: Permission; action: string }[];
}

/** `school_students:read` → area `school_students`, action `read`. */
export function splitPermission(name: string): { area: string; action: string } {
  const at = name.indexOf(":");
  if (at === -1) return { area: name, action: name };
  return { area: name.slice(0, at), action: name.slice(at + 1) };
}

/** `school_students` → `School students`. */
export function humanise(code: string): string {
  const words = code.replace(/[_.:]+/g, " ").trim();
  return words.charAt(0).toLocaleUpperCase() + words.slice(1);
}

/** The catalogue as one row per area, filtered by area, action or description text. */
export function permissionAreas(catalog: Permission[], filter: string): PermissionArea[] {
  const query = filter.trim().toLocaleLowerCase();
  const areas = new Map<string, PermissionArea>();
  for (const permission of catalog) {
    const { area, action } = splitPermission(permission.name);
    const text = `${humanise(area)} ${humanise(action)} ${permission.name} ${permission.description}`;
    if (query && !text.toLocaleLowerCase().includes(query)) continue;
    const row = areas.get(area) ?? { key: area, items: [] };
    row.items.push({ permission, action });
    areas.set(area, row);
  }
  return [...areas.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export type PermissionColumn = "view" | "manage" | "other";

const VIEW_ACTIONS = new Set(["read", "page_view", "read_changes"]);
const MANAGE_ACTIONS = new Set(["manage", "write", "create", "admin"]);

/** Which grid column an action belongs in: viewing, changing, or a one-off extra. */
export function permissionColumn(action: string): PermissionColumn {
  if (VIEW_ACTIONS.has(action)) return "view";
  if (MANAGE_ACTIONS.has(action)) return "manage";
  return "other";
}

export type PermissionGroup = "people" | "learning" | "schools" | "system";

const AREA_GROUPS: Record<string, PermissionGroup> = {
  users: "people",
  rbac: "people",
  auth: "people",
  support: "people",
  curriculum: "learning",
  content: "learning",
  enrollment: "learning",
  activities: "learning",
  organisations: "schools",
  school_leads: "schools",
  school_students: "schools",
};

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  "people",
  "learning",
  "schools",
  "system",
];

/** The sidebar section an area sits under; anything unknown falls under System. */
export function permissionGroup(area: string): PermissionGroup {
  return AREA_GROUPS[area] ?? "system";
}

/**
 * Applies one tick: turning on a change or extra also turns on viewing that area,
 * and turning off viewing turns off everything in the area.
 */
export function togglePermission(
  selected: Set<string>,
  area: PermissionArea,
  name: string,
  on: boolean,
): Set<string> {
  const next = new Set(selected);
  const views = area.items
    .filter((item) => permissionColumn(item.action) === "view")
    .map((item) => item.permission.name);
  const isView = views.includes(name);
  if (on) {
    next.add(name);
    if (!isView) for (const view of views) next.add(view);
  } else if (isView && views.every((view) => view === name || !next.has(view))) {
    for (const item of area.items) next.delete(item.permission.name);
  } else {
    next.delete(name);
  }
  return next;
}
