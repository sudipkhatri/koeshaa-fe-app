import { describe, expect, it } from "vitest";

import { parseAccountSearch } from "./account-search";

describe("parseAccountSearch", () => {
  it("searches a Nepal mobile number exactly", () => {
    expect(parseAccountSearch("9800000002")).toEqual({
      name: null,
      identifierKind: "phone",
      identifier: "+9779800000002",
    });
  });

  it("searches an email exactly", () => {
    expect(parseAccountSearch(" Sita@Example.com ").identifierKind).toBe("email");
  });

  it("searches anything else by name, and nothing when empty", () => {
    expect(parseAccountSearch("Sita")).toEqual({
      name: "Sita",
      identifierKind: null,
      identifier: null,
    });
    expect(parseAccountSearch("123")).toEqual({
      name: "123",
      identifierKind: null,
      identifier: null,
    });
    expect(parseAccountSearch("  ").name).toBeNull();
  });
});
