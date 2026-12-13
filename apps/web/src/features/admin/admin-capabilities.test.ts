import { describe, expect, it } from "vitest";

import { ADMIN_NAV_PERMISSIONS, ADMIN_PERM, permissionsForAdminPath } from "./admin-capabilities";

describe("permissionsForAdminPath", () => {
  it("maps content paths to content and curriculum read", () => {
    expect(permissionsForAdminPath("/admin/content")).toEqual([
      ADMIN_PERM.contentRead,
      ADMIN_PERM.curriculumRead,
    ]);
    expect(permissionsForAdminPath("/admin/content/new")).toEqual(
      ADMIN_NAV_PERMISSIONS["/admin/content"],
    );
  });

  it("allows overview and account with no extra permissions", () => {
    expect(permissionsForAdminPath("/admin")).toEqual([]);
    expect(permissionsForAdminPath("/admin/account/security")).toEqual([]);
  });
});
