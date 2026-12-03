import { describe, expect, it } from "vitest";

import { collectAll } from "./pagination";

describe("collectAll", () => {
  it("keeps paging past 500 rows until the total is reached", async () => {
    const rows = Array.from({ length: 730 }, (_, index) => index);
    const offsets: number[] = [];
    const found = await collectAll(async (limit, offset) => {
      offsets.push(offset);
      return { items: rows.slice(offset, offset + limit), total: rows.length };
    });
    expect(found).toEqual(rows);
    expect(offsets).toEqual([0, 100, 200, 300, 400, 500, 600, 700]);
  });

  it("stops on a short page even when the total is missing", async () => {
    let calls = 0;
    const found = await collectAll(async () => {
      calls += 1;
      return { items: ["a", "b"], total: Number.POSITIVE_INFINITY };
    });
    expect(found).toEqual(["a", "b"]);
    expect(calls).toBe(1);
  });
});
