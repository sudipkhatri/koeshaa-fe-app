import type { DriveNode } from "./api";

export type FileType = "all" | "folders" | "documents" | "images" | "videos" | "other";
export type SortKey = "name" | "size" | "updated";
export type SortDirection = "asc" | "desc";

export const FILE_TYPES: readonly FileType[] = [
  "all",
  "folders",
  "documents",
  "images",
  "videos",
  "other",
];

const DOCUMENT = /^(application\/(pdf|msword|vnd\.|rtf|json)|text\/)/;

/** Which type filter a node falls under (`all` is never returned). */
export function fileType(node: DriveNode): Exclude<FileType, "all"> {
  if (node.kind === "folder") return "folders";
  const type = node.content_type ?? "";
  if (type.startsWith("image/")) return "images";
  if (type.startsWith("video/")) return "videos";
  if (DOCUMENT.test(type)) return "documents";
  return "other";
}

/** Items matching the search and type, sorted; folders always come before files. */
export function arrange(
  items: DriveNode[],
  options: { search: string; type: FileType; sort: SortKey; direction: SortDirection },
  locale: string,
): DriveNode[] {
  const query = options.search.trim().toLocaleLowerCase();
  const sign = options.direction === "asc" ? 1 : -1;
  const compare = (a: DriveNode, b: DriveNode): number => {
    if (options.sort === "size") return ((a.size ?? 0) - (b.size ?? 0)) * sign;
    if (options.sort === "updated") return a.updated_at.localeCompare(b.updated_at) * sign;
    return a.name.localeCompare(b.name, locale, { numeric: true, sensitivity: "base" }) * sign;
  };
  return items
    .filter(
      (node) =>
        (!query || node.name.toLocaleLowerCase().includes(query)) &&
        (options.type === "all" || fileType(node) === options.type),
    )
    .sort((a, b) => (a.kind === b.kind ? compare(a, b) : a.kind === "folder" ? -1 : 1));
}
