import { ULID_PATTERN } from "@keoshaa/core";

import { newUlid } from "./ulid";

describe("newUlid", () => {
  it("makes a valid ULID", () => {
    expect(newUlid()).toMatch(ULID_PATTERN);
  });

  it("starts with the time so ids sort by creation", () => {
    expect(newUlid(0).slice(0, 10)).toBe("0000000000");
    expect(newUlid(1_000).localeCompare(newUlid(2_000))).toBeLessThan(0);
  });
});
