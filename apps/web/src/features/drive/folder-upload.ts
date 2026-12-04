import type { DriveNode } from "./api";

/** Files from a folder picker or drop, grouped by their folder inside it ("" is the top). */
export function groupByFolder(files: readonly File[]): Map<string, File[]> {
  const groups = new Map<string, File[]>();
  for (const file of files) {
    const relative = file.webkitRelativePath || file.name;
    const dir = relative.includes("/") ? relative.slice(0, relative.lastIndexOf("/")) : "";
    groups.set(dir, [...(groups.get(dir) ?? []), file]);
  }
  return groups;
}

/**
 * Creates every folder the files sit in, parents first, under `rootId`, and returns
 * the drive folder id for each relative folder path.
 */
export async function ensureFolders(
  dirs: Iterable<string>,
  rootId: string | null,
  create: (name: string, parentId: string | null) => Promise<DriveNode>,
): Promise<Map<string, string | null>> {
  const ids = new Map<string, string | null>([["", rootId]]);
  const all = new Set<string>();
  for (const dir of dirs) {
    const parts = dir.split("/").filter(Boolean);
    for (let i = 1; i <= parts.length; i += 1) all.add(parts.slice(0, i).join("/"));
  }
  const ordered = [...all].sort((a, b) => a.split("/").length - b.split("/").length);
  for (const path of ordered) {
    const cut = path.lastIndexOf("/");
    const parent = cut === -1 ? "" : path.slice(0, cut);
    const folder = await create(path.slice(cut + 1), ids.get(parent) ?? rootId);
    ids.set(path, folder.id);
  }
  return ids;
}
