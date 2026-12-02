import { describe, expect, it } from "vitest";

import { changedFields } from "./changed-fields";

describe("changedFields", () => {
  it("keeps only the fields that differ", () => {
    expect(
      changedFields(
        { name: "Himalaya", phone: "+9779800000044", vat: true },
        { name: "Himalaya", phone: null, vat: true },
      ),
    ).toEqual({ phone: "+9779800000044" });
  });

  it("compares nested values and treats a missing value as null", () => {
    expect(
      changedFields(
        { address: { ward: "4" }, title: null },
        { address: { ward: "4" }, title: undefined },
      ),
    ).toEqual({});
    expect(changedFields({ address: null }, { address: { ward: "4" } })).toEqual({ address: null });
  });

  it("keeps Nepali text changes", () => {
    expect(changedFields({ name: "हिमालय" }, { name: "Himalaya" })).toEqual({ name: "हिमालय" });
  });
});
