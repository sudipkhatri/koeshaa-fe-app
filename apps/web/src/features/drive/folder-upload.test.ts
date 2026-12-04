import { describe, expect, it, vi } from "vitest";

import type { DriveNode } from "./api";
import { ensureFolders, groupByFolder } from "./folder-upload";

function file(path: string): File {
  const value = new File(["x"], path.split("/").pop() ?? path);
  Object.defineProperty(value, "webkitRelativePath", { value: path });
  return value;
}

describe("groupByFolder", () => {
  it("groups files by the folder they sit in", () => {
    const groups = groupByFolder([file("Class/a.pdf"), file("Class/Unit 1/b.pdf"), file("c.pdf")]);
    expect([...groups.keys()].sort()).toEqual(["", "Class", "Class/Unit 1"]);
    expect(groups.get("Class/Unit 1")?.map((f) => f.name)).toEqual(["b.pdf"]);
  });
});

describe("ensureFolders", () => {
  it("creates parents before children and maps each path to its id", async () => {
    const create = vi.fn(async (name: string, parentId: string | null) => {
      return { id: `${parentId ?? "root"}>${name}` } as DriveNode;
    });
    const ids = await ensureFolders(["Class/Unit 1", "Class"], "top", create);
    expect(create.mock.calls).toEqual([
      ["Class", "top"],
      ["Unit 1", "top>Class"],
    ]);
    expect(ids.get("Class/Unit 1")).toBe("top>Class>Unit 1");
    expect(ids.get("")).toBe("top");
  });
});
