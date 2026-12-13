import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";
import { ORG, OTHER } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool, school } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolHomeScreen } from "./SchoolHomeScreen";
import { SchoolPickerScreen } from "./SchoolPickerScreen";
import { canDoLabel } from "./school-api";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

describe("canDoLabel", () => {
  it("maps school_admin to everything and school_staff to read only", () => {
    expect(canDoLabel(["school_admin"])).toBe("everything");
    expect(canDoLabel(["school_staff"])).toBe("readOnly");
    expect(canDoLabel(["custom"])).toBe("mixed");
  });
});

describe("school picker", () => {
  beforeEach(() => {
    replace.mockReset();
  });

  it("redirects when there is exactly one school", async () => {
    mockMeAndSchools([school()]);
    renderAdmin(<SchoolPickerScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(`/school/${ORG}`));
  });

  it("lists schools when there are several", async () => {
    mockMeAndSchools([school(ORG, "Everest"), school(OTHER, "Janata")]);
    renderAdmin(<SchoolPickerScreen />);
    expect(await screen.findByRole("heading", { name: "Your schools" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Everest/ }).getAttribute("href")).toBe(
      `/school/${ORG}`,
    );
    expect(screen.getByRole("link", { name: /Janata/ }).getAttribute("href")).toBe(
      `/school/${OTHER}`,
    );
  });

  it("shows empty when there are no schools", async () => {
    mockMeAndSchools([]);
    renderAdmin(<SchoolPickerScreen />);
    expect(await screen.findByRole("heading", { name: "No schools yet" })).toBeTruthy();
  });
});

describe("school overview", () => {
  it("shows seats and quiet counts from the live APIs", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/organisations/${ORG}/seats`, () =>
        ok({
          academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
          seats: 120,
          used: 118,
          free: 2,
          ends_on: "2027-04-13",
        }),
      ),
      http.get(`${API}/api/v1/organisations/${ORG}/contracts`, () =>
        ok([
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1",
            organisation_id: ORG,
            academic_year_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1",
            seats: 120,
            used: 118,
            free: 2,
            price_per_seat_paisa: 150000,
            status: "active",
            created_at: "2026-04-01T04:00:00Z",
            ends_on: "2027-04-13",
          },
        ]),
      ),
      http.get(`${API}/api/v1/organisations/${ORG}/progress`, () =>
        ok({
          refreshed_at: "2026-10-20T04:00:00Z",
          classes: [
            {
              grade_level_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
              grade_name: "Class 9",
              section: null,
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
    renderSchool(<SchoolHomeScreen organisationId={ORG} />);
    expect(await screen.findByText("2 seats left of 120")).toBeTruthy();
    expect(screen.getByText("118")).toBeTruthy();
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.getByText("Pressure in liquids")).toBeTruthy();
    expect(screen.getByText("13 Apr 2027")).toBeTruthy();
    expect(screen.getByText(/Signed in and studied this week have no endpoint/i)).toBeTruthy();
    expect(screen.getAllByText("API to be added").length).toBeGreaterThan(0);
  });

  it("shows no connection when seats fail", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/organisations/${ORG}/seats`, () => HttpResponse.error()),
      http.get(`${API}/api/v1/organisations/${ORG}/contracts`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/progress`, () =>
        ok({ refreshed_at: "2026-10-20T04:00:00Z", classes: [] }),
      ),
    );
    renderSchool(<SchoolHomeScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });
});
