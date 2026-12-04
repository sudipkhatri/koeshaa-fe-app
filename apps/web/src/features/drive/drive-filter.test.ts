import { describe, expect, it } from "vitest";

import type { DriveNode } from "./api";
import { arrange, fileType } from "./drive-filter";

function node(name: string, extra: Partial<DriveNode> = {}): DriveNode {
  return {
    id: name,
    kind: "file",
    name,
    parent_id: null,
    size: 10,
    content_type: "application/pdf",
    scan_status: "clean",
    created_by: "u",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...extra,
  } as DriveNode;
}

describe("fileType", () => {
  it("sorts nodes into the filter groups", () => {
    expect(fileType(node("a", { kind: "folder", content_type: null }))).toBe("folders");
    expect(fileType(node("a", { content_type: "image/png" }))).toBe("images");
    expect(fileType(node("a", { content_type: "video/mp4" }))).toBe("videos");
    expect(fileType(node("a", { content_type: "application/pdf" }))).toBe("documents");
    expect(fileType(node("a", { content_type: "text/csv" }))).toBe("documents");
    expect(fileType(node("a", { content_type: "application/zip" }))).toBe("other");
  });
});

describe("arrange", () => {
  const items = [
    node("Report 10.pdf", { size: 5, updated_at: "2026-03-01T00:00:00Z" }),
    node("photo.png", { content_type: "image/png", size: 50 }),
    node("Report 2.pdf", { size: 20, updated_at: "2026-02-01T00:00:00Z" }),
    node("Zebra", { kind: "folder", content_type: null, size: null }),
  ];
  const base = {
    search: "",
    type: "all" as const,
    sort: "name" as const,
    direction: "asc" as const,
  };

  it("keeps folders first and sorts names naturally", () => {
    expect(arrange(items, base, "en").map((n) => n.name)).toEqual([
      "Zebra",
      "photo.png",
      "Report 2.pdf",
      "Report 10.pdf",
    ]);
  });

  it("filters by search text and type", () => {
    expect(arrange(items, { ...base, search: "report" }, "en")).toHaveLength(2);
    expect(arrange(items, { ...base, type: "images" }, "en").map((n) => n.name)).toEqual([
      "photo.png",
    ]);
  });

  it("sorts by size or date in either direction", () => {
    expect(
      arrange(items, { ...base, sort: "size", direction: "desc" }, "en").map((n) => n.name),
    ).toEqual(["Zebra", "photo.png", "Report 2.pdf", "Report 10.pdf"]);
    expect(
      arrange(items, { ...base, sort: "updated", direction: "desc", type: "documents" }, "en").map(
        (n) => n.name,
      ),
    ).toEqual(["Report 10.pdf", "Report 2.pdf"]);
  });
});
