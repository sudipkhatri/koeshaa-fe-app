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
