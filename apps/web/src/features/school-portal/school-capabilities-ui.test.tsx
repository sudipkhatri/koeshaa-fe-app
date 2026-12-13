import { http, HttpResponse } from "msw";
import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORG, USER } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool, school } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolNav } from "./SchoolNav";
import { SchoolStudentsScreen } from "./SchoolStudentsScreen";

vi.mock("next/navigation", () => ({
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe("school capability UI", () => {
  beforeEach(() => {
    mockMeAndSchools([school()]);
  });

  it("shows manage links for school_admin via role fallback", async () => {
    renderSchool(
      <SchoolNav
        organisationId={ORG}
        school={school()}
        onSignOut={() => undefined}
        onSignOutEverywhere={async () => undefined}
        menuOpen
        onClose={() => undefined}
      />,
    );
    expect(await screen.findByRole("link", { name: "Add students" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Students" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Drive" })).toBeNull();
  });

  it("hides Add students for school_staff and omits add-student actions", async () => {
    mockMeAndSchools([{ ...school(), role: "school_staff" }]);
    renderSchool(
      <SchoolNav
        organisationId={ORG}
        school={{ ...school(), role: "school_staff" }}
        onSignOut={() => undefined}
        onSignOutEverywhere={async () => undefined}
        menuOpen
        onClose={() => undefined}
      />,
    );
    expect(await screen.findByRole("link", { name: "Students" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Add students" })).toBeNull();
    });

    server.use(
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 10,
              used: 0,
              free: 10,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
      http.get(`${API}/api/v1/curriculum/grade-levels`, () => ok([])),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "Students" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add a student" })).toBeNull();
  });

  it("uses rbac effective grants when the access call succeeds", async () => {
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        ok({
          user_id: USER,
          account_kind: "member",
          status: "active",
          roles: [],
          direct_permissions: [],
          effective_platform: [],
          effective_by_organisation: {
            [ORG]: ["organisations:read", "school_students:read"],
          },
        }),
      ),
    );
    renderSchool(
      <SchoolNav
        organisationId={ORG}
        school={school()}
        onSignOut={() => undefined}
        onSignOutEverywhere={async () => undefined}
        menuOpen
        onClose={() => undefined}
      />,
    );
    expect(await screen.findByRole("link", { name: "Students" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Add students" })).toBeNull();
    });
  });
});
