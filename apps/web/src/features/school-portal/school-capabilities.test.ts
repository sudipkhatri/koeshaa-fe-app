import { describe, expect, it } from "vitest";

import { permissionIsGranted } from "@/lib/permissions";

import {
  SCHOOL_ROLE_DEFAULT_PERMISSIONS,
  mergePlatformAndOrganisationPermissions,
  permissionForSchoolPath,
  permissionsForSchoolRole,
} from "./school-capabilities";

const ORG = "01J9Z8Y7X6W5V4T3S2R1Q0P9N8";

describe("permissionsForSchoolRole", () => {
  it("matches backend school_admin and school_staff defaults", () => {
    expect([...permissionsForSchoolRole("school_admin")].sort()).toEqual(
      [...SCHOOL_ROLE_DEFAULT_PERMISSIONS.school_admin!].sort(),
    );
    expect([...permissionsForSchoolRole("school_staff")].sort()).toEqual(
      [...SCHOOL_ROLE_DEFAULT_PERMISSIONS.school_staff!].sort(),
    );
    expect(permissionsForSchoolRole("unknown").size).toBe(0);
  });
});

describe("mergePlatformAndOrganisationPermissions", () => {
  it("merges platform grants with the organisation scope", () => {
    const granted = mergePlatformAndOrganisationPermissions(
      ["notifications:read"],
      { [ORG]: ["school_students:read"], other: ["organisations:manage"] },
      ORG,
    );
    expect(permissionIsGranted(granted, "notifications:read")).toBe(true);
    expect(permissionIsGranted(granted, "school_students:read")).toBe(true);
    expect(permissionIsGranted(granted, "organisations:manage")).toBe(false);
  });
});

describe("permissionForSchoolPath", () => {
  it("maps school paths to the permission that opens them", () => {
    expect(permissionForSchoolPath(`/school/${ORG}`, ORG)).toBe("organisations:read");
    expect(permissionForSchoolPath(`/school/${ORG}/students/${ORG}`, ORG)).toBe(
      "school_students:read",
    );
    expect(permissionForSchoolPath(`/school/${ORG}/import`, ORG)).toBe("school_students:manage");
    expect(permissionForSchoolPath(`/school/${ORG}/drive`, ORG)).toBeNull();
    expect(permissionForSchoolPath(`/school/${ORG}/account/security`, ORG)).toBe(
      "organisations:read",
    );
  });
});
