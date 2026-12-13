import { describe, expect, it } from "vitest";

import {
  allPermissionsAreGranted,
  callerHasEveryPermission,
  callerHasPermission,
  permissionIsGranted,
} from "./permissions";

describe("permissionIsGranted", () => {
  it("matches exact, area wildcard and star", () => {
    expect(permissionIsGranted(new Set(["content:read"]), "content:read")).toBe(true);
    expect(permissionIsGranted(new Set(["content:*"]), "content:manage")).toBe(true);
    expect(permissionIsGranted(new Set(["*"]), "users:read")).toBe(true);
    expect(permissionIsGranted(new Set(["users:read"]), "content:read")).toBe(false);
  });
});

describe("allPermissionsAreGranted", () => {
  it("requires every permission", () => {
    const granted = new Set(["content:read", "curriculum:read"]);
    expect(allPermissionsAreGranted(granted, ["content:read", "curriculum:read"])).toBe(true);
    expect(allPermissionsAreGranted(granted, ["content:read", "content:manage"])).toBe(false);
    expect(allPermissionsAreGranted(granted, [])).toBe(true);
  });
});

describe("callerHasPermission / callerHasEveryPermission", () => {
  it("honours allow vs deny when grants are unknown", () => {
    expect(callerHasPermission(null, "content:read", "allow")).toBe(true);
    expect(callerHasPermission(null, "content:read", "deny")).toBe(false);
    expect(callerHasEveryPermission(null, ["content:read"], "allow")).toBe(true);
    expect(callerHasEveryPermission(null, ["content:read"], "deny")).toBe(false);
    expect(callerHasEveryPermission(null, [], "deny")).toBe(true);
  });

  it("checks the granted set when known", () => {
    const granted = new Set(["content:read"]);
    expect(callerHasPermission(granted, "content:read", "deny")).toBe(true);
    expect(callerHasPermission(granted, "content:manage", "allow")).toBe(false);
  });
});
