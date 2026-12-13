import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORG, USER, OTHER, ADDED } from "@/test/school-portal-ids";
import {
  mockMeAndSchools,
  ok,
  organisation,
  renderSchool,
  school,
} from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolDetailsScreen } from "./SchoolDetailsScreen";
import { SchoolPeopleScreen } from "./SchoolPeopleScreen";
import { SchoolProgressScreen } from "./SchoolProgressScreen";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

describe("school progress", () => {
  it("lists class cards from the progress overview", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/organisations/${ORG}/progress`, () =>
        ok({
          refreshed_at: "2026-10-20T04:00:00Z",
          classes: [
            {
              grade_level_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
              grade_name: "Class 9",
              section: "A",
              students: 32,
              figures: { ideas_learnt: 40, chapters_done: 3, active_days_per_week: 2.5 },
              inactive_students: 5,
              weak_topics: [
                {
                  topic_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9T1",
                  topic_name: "Pressure in liquids",
                  chapter_number: 4,
                  chapter_name: "Fluids",
                  mistake_ideas: 12,
                },
              ],
            },
          ],
        }),
      ),
    );
    renderSchool(<SchoolProgressScreen organisationId={ORG} />);
    expect(await screen.findByText("Class 9 · A")).toBeTruthy();
    expect(screen.getByText("Pressure in liquids")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open class" }).getAttribute("href")).toBe(
      `/school/${ORG}/progress/01J9Z8Y7X6W5V4T3S2R1Q0P9G9?section=A`,
    );
  });

  it("shows empty when there are no classes", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/organisations/${ORG}/progress`, () =>
        ok({ refreshed_at: "2026-10-20T04:00:00Z", classes: [] }),
      ),
    );
    renderSchool(<SchoolProgressScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "No class progress" })).toBeTruthy();
  });

  it("shows no connection when progress fails", async () => {
    mockMeAndSchools();
    server.use(http.get(`${API}/api/v1/organisations/${ORG}/progress`, () => HttpResponse.error()));
    renderSchool(<SchoolProgressScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });
});

describe("school people", () => {
  beforeEach(() => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/organisations/:id/members`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              user_id: USER,
              name: "Hari Adhikari",
              roles: ["school_admin"],
              title: "Principal",
              joined_at: "2026-01-02T04:15:00Z",
            },
            {
              user_id: OTHER,
              name: "Sarita Lama",
              roles: ["school_staff"],
              title: "Vice principal",
              joined_at: "2026-01-02T04:15:00Z",
            },
          ],
          meta: { pagination: { limit: 20, next_cursor: null, has_more: false } },
        }),
      ),
    );
  });

  it("lists members and derives Can do from roles", async () => {
    renderSchool(<SchoolPeopleScreen organisationId={ORG} />);
    expect(await screen.findByText("Hari Adhikari")).toBeTruthy();
    expect(screen.getByText("Everything here")).toBeTruthy();
    expect(screen.getByText("Read only")).toBeTruthy();
    expect(screen.getByText(/Can do column/i)).toBeTruthy();
  });

  it("adds a member by phone without looking up the account first", async () => {
    let body: unknown;
    let lookedUp = false;
    server.use(
      http.get(`${API}/api/v1/users`, () => {
        lookedUp = true;
        return HttpResponse.json({ success: true, data: [] });
      }),
      http.post(`${API}/api/v1/organisations/:id/members`, async ({ request }) => {
        body = await request.json();
        return ok({
          user_id: ADDED,
          name: "Anita",
          roles: ["school_staff"],
          title: "Coordinator",
          joined_at: "2026-01-03T00:00:00Z",
        });
      }),
    );
    renderSchool(<SchoolPeopleScreen organisationId={ORG} />);
    await screen.findByText("Hari Adhikari");
    fireEvent.click(await screen.findByRole("button", { name: "Add someone" }));
    fireEvent.change(screen.getByLabelText("Phone or email"), {
      target: { value: "9800000071" },
    });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Coordinator" } });
    fireEvent.click(screen.getByRole("button", { name: "Find and add" }));
    await waitFor(() =>
      expect(body).toEqual({
        identifier: "+9779800000071",
        role: "school_staff",
        title: "Coordinator",
      }),
    );
    expect(lookedUp).toBe(false);
  });

  it("shows the no-account message when the server cannot find the sign-in", async () => {
    server.use(
      http.post(`${API}/api/v1/organisations/:id/members`, () =>
        HttpResponse.json(
          { success: false, error: { code: "USER_NOT_FOUND", message: "User not found" } },
          { status: 404 },
        ),
      ),
    );
    renderSchool(<SchoolPeopleScreen organisationId={ORG} />);
    await screen.findByText("Hari Adhikari");
    fireEvent.click(await screen.findByRole("button", { name: "Add someone" }));
    fireEvent.change(screen.getByLabelText("Phone or email"), {
      target: { value: "nobody@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Find and add" }));
    expect(await screen.findByText("No account matches that sign-in.")).toBeTruthy();
  });

  it("rejects a username, which the server cannot resolve", async () => {
    renderSchool(<SchoolPeopleScreen organisationId={ORG} />);
    await screen.findByText("Hari Adhikari");
    fireEvent.click(await screen.findByRole("button", { name: "Add someone" }));
    fireEvent.change(screen.getByLabelText("Phone or email"), { target: { value: "anita_r" } });
    fireEvent.click(screen.getByRole("button", { name: "Find and add" }));
    expect(await screen.findByText("Enter a phone number, email or account id.")).toBeTruthy();
  });
});

describe("school details", () => {
  it("shows a read-only profile for school handlers without organisations:manage", async () => {
    mockMeAndSchools([school(ORG, "Everest School"), school(OTHER, "Janata")]);
    server.use(http.get(`${API}/api/v1/organisations/:id`, () => ok(organisation())));
    renderSchool(<SchoolDetailsScreen organisationId={ORG} />);
    expect(await screen.findByRole("link", { name: "Janata" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /Name/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "The school" })).toBeTruthy();
  });

  it("loads the school and saves a patch when the caller has organisations:manage", async () => {
    let body: unknown;
    mockMeAndSchools([school(ORG, "Everest School"), school(OTHER, "Janata")]);
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        ok({
          user_id: USER,
          account_kind: "staff",
          status: "active",
          roles: [],
          direct_permissions: [],
          effective_platform: ["organisations:read", "organisations:manage"],
          effective_by_organisation: {},
        }),
      ),
      http.get(`${API}/api/v1/organisations/:id`, () => ok(organisation())),
      http.patch(`${API}/api/v1/organisations/:id`, async ({ request }) => {
        body = await request.json();
        return ok(organisation("Everest Secondary"));
      }),
    );
    renderSchool(<SchoolDetailsScreen organisationId={ORG} />);
    const name = await screen.findByRole("textbox", { name: /Name/ });
    fireEvent.change(name, { target: { value: "Everest Secondary" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save" })[0]!);
    await waitFor(() => expect(body).toEqual({ name: "Everest Secondary" }));
    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Janata" }).getAttribute("href")).toBe(
      `/school/${OTHER}`,
    );
  });
});
