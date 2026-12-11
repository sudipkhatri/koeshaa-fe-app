import { describe, expect, it } from "vitest";

import { loginHref, safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps console and portal paths", () => {
    expect(safeNext("/admin/account/notifications")).toBe("/admin/account/notifications");
    expect(safeNext("/school/01J9/people?tab=x")).toBe("/school/01J9/people?tab=x");
  });

  it("refuses other sites and other paths", () => {
    expect(safeNext("https://evil.test")).toBe("/admin");
    expect(safeNext("//evil.test/admin")).toBe("/admin");
    expect(safeNext("/\\evil.test")).toBe("/admin");
    expect(safeNext("/pricing")).toBe("/admin");
    expect(safeNext(null)).toBe("/admin");
  });

  it("builds the login address", () => {
    expect(loginHref("/admin/roles")).toBe("/login?next=%2Fadmin%2Froles");
  });
});
