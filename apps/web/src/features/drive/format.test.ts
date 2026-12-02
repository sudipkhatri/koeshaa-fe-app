import { describe, expect, it } from "vitest";

import { formatBytes } from "./format";

describe("formatBytes", () => {
  it("never shows bare bytes", () => {
    expect(formatBytes(0, "en")).toBe("0 kB");
    expect(formatBytes(512, "en")).toBe("0.5 kB");
  });

  it("steps up through kB, MB and GB", () => {
    expect(formatBytes(880_640, "en")).toBe("860 kB");
    expect(formatBytes(2_516_582, "en")).toBe("2.4 MB");
    expect(formatBytes(107_374_182_400, "en")).toBe("100 GB");
  });
});
