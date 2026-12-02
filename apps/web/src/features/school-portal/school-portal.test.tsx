import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LEAD_ID, renderAdmin } from "@/features/admin/admin-test-utils";
import { API, server } from "@/test/server";

import { SchoolShellStub } from "./SchoolApp";
import { SchoolDetailsScreen } from "./SchoolDetailsScreen";
import { SchoolHomeScreen } from "./SchoolHomeScreen";
import { SchoolPeopleScreen } from "./SchoolPeopleScreen";
import { SchoolPickerScreen } from "./SchoolPickerScreen";
import { SchoolProgressScreen } from "./SchoolProgressScreen";
import { SchoolStudentsScreen } from "./SchoolStudentsScreen";
import { canDoLabel } from "./school-api";

const ORG = LEAD_ID;
const USER = "01J9Z8Y7X6W5V4T3S2R1Q0P9N7";
const OTHER = "01J9Z8Y7X6W5V4T3S2R1Q0P9N6";
const ADDED = "01J9Z8Y7X6W5V4T3S2R1Q0P9N5";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

function ok(data: unknown) {
  return HttpResponse.json({ success: true, data });
}

function school(id = ORG, name = "Everest School") {
  return {
    organisation_id: id,
    name,
    kind: "school",
    status: "active",
    role: "school_admin",
    title: "Principal",
    joined_at: "2026-01-02T04:15:00Z",
  };
}

function organisation(name = "Everest School") {
  return {
    id: ORG,
    name,
    kind: "school",
    status: "active",
    contact_phone: "+9779800000001",
    pan_number: "301234567",
    vat_registered: true,
    created_at: "2026-01-02T04:15:00Z",
    address: {
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Lazimpat",
      ward: "2",
    },
  };
}

function mockMeAndSchools(schools = [school()]) {
  server.use(
    http.get(`${API}/api/v1/me`, () =>
      ok({
        user: {
          id: USER,
          account_kind: "member",
          status: "active",
          name: "Hari Adhikari",
          date_of_birth: null,
          dob_source: null,
          source: "self",
          locale: "en",
          mfa_required: false,
          must_change_password: false,
          under_13: false,
          identifiers: [],
          created_at: "2026-01-02T04:15:00Z",
          purge_after: null,
        },
        permissions: [],
      }),
    ),
    http.get(`${API}/api/v1/me/schools`, () => ok(schools)),
  );
}

function renderSchool(ui: React.ReactNode) {
  return renderAdmin(<SchoolShellStub>{ui}</SchoolShellStub>);
}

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

describe("school students", () => {
  it("lists students with seats from the same response", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
        ok([
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
            code: "9",
            name: "Class 9",
            sort_order: 9,
            has_streams: false,
            final_exam_name: "",
            retired_at: null,
          },
        ]),
      ),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [
              {
                user_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9S1",
                enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
                name: "Asha Shrestha",
                grade_level_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
                grade_level: "Class 9",
                section: "A",
                added_at: "2026-04-14T04:00:00Z",
              },
            ],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 120,
              used: 118,
              free: 2,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    expect(await screen.findByText("Asha Shrestha")).toBeTruthy();
    expect(screen.getByText(/118 of 120 seats/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Asha Shrestha/ }).getAttribute("href")).toBe(
      `/school/${ORG}/students/01J9Z8Y7X6W5V4T3S2R1Q0P9S1`,
    );
  });

  it("creates a student and shows the temporary password once", async () => {
    mockMeAndSchools();
    const gradeId = "01J9Z8Y7X6W5V4T3S2R1Q0P9G9";
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
        ok([
          {
            id: gradeId,
            code: "9",
            name: "Class 9",
            sort_order: 9,
            has_streams: false,
            final_exam_name: "",
            retired_at: null,
          },
        ]),
      ),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 120,
              used: 118,
              free: 2,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
      http.post(`${API}/api/v1/organisations/${ORG}/students`, async ({ request }) => {
        const body = await request.json();
        expect(body).toMatchObject({
          name: "Mina Rai",
          grade_level_id: gradeId,
          date_of_birth: "2012-05-01",
        });
        return ok({
          user_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9S2",
          enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E2",
          username: "mina.rai",
          temporary_password: "Tmp-Pass-9",
        });
      }),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a student" }));
    const form = await screen.findByRole("form", { name: "Add a student" });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Mina Rai" } });
    fireEvent.change(screen.getByLabelText("Date of birth"), {
      target: { value: "2012-05-01" },
    });
    fireEvent.submit(form);
    expect(await screen.findByText("mina.rai")).toBeTruthy();
    expect(screen.getByText("Tmp-Pass-9")).toBeTruthy();
  });

  it("shows empty when there are no students", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () => ok([])),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 120,
              used: 0,
              free: 120,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "No students" })).toBeTruthy();
  });

  it("shows no connection when the students list fails", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () => ok([])),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () => HttpResponse.error()),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("keeps typed values when create is offline and blocks a second submit", async () => {
    mockMeAndSchools();
    const gradeId = "01J9Z8Y7X6W5V4T3S2R1Q0P9G9";
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
        ok([
          {
            id: gradeId,
            code: "9",
            name: "Class 9",
            sort_order: 9,
            has_streams: false,
            final_exam_name: "",
            retired_at: null,
          },
        ]),
      ),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 120,
              used: 118,
              free: 2,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
      http.post(`${API}/api/v1/organisations/${ORG}/students`, () => HttpResponse.error()),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a student" }));
    const form = await screen.findByRole("form", { name: "Add a student" });
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Mina Rai" } });
    fireEvent.change(within(form).getByLabelText("Date of birth"), {
      target: { value: "2012-05-01" },
    });
    fireEvent.submit(form);
    expect(await within(form).findByRole("button", { name: "No connection" })).toBeTruthy();
    expect((within(form).getByLabelText("Name") as HTMLInputElement).value).toBe("Mina Rai");
    expect((within(form).getByLabelText("Date of birth") as HTMLInputElement).value).toBe(
      "2012-05-01",
    );
  });

  it("shows client validation when name and date are missing", async () => {
    mockMeAndSchools();
    server.use(
      http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
        ok([
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
            code: "9",
            name: "Class 9",
            sort_order: 9,
            has_streams: false,
            final_exam_name: "",
            retired_at: null,
          },
        ]),
      ),
      http.get(`${API}/api/v1/curriculum/streams`, () => ok([])),
      http.get(`${API}/api/v1/organisations/${ORG}/students`, () =>
        HttpResponse.json({
          success: true,
          data: {
            students: [],
            seats: {
              academic_year: { id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1", label: "2083" },
              seats: 120,
              used: 118,
              free: 2,
            },
          },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        }),
      ),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a student" }));
    fireEvent.submit(await screen.findByRole("form", { name: "Add a student" }));
    expect(await screen.findByText("Enter a name.")).toBeTruthy();
    expect(screen.getByText("Enter a date as YYYY-MM-DD.")).toBeTruthy();
  });
});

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
    fireEvent.click(screen.getByRole("button", { name: "Add someone" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Add someone" }));
    fireEvent.change(screen.getByLabelText("Phone or email"), {
      target: { value: "nobody@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Find and add" }));
    expect(await screen.findByText("No account matches that sign-in.")).toBeTruthy();
  });

  it("rejects a username, which the server cannot resolve", async () => {
    renderSchool(<SchoolPeopleScreen organisationId={ORG} />);
    await screen.findByText("Hari Adhikari");
    fireEvent.click(screen.getByRole("button", { name: "Add someone" }));
    fireEvent.change(screen.getByLabelText("Phone or email"), { target: { value: "anita_r" } });
    fireEvent.click(screen.getByRole("button", { name: "Find and add" }));
    expect(await screen.findByText("Enter a phone number, email or account id.")).toBeTruthy();
  });
});

describe("school details", () => {
  it("loads the school and saves a patch", async () => {
    let body: unknown;
    mockMeAndSchools([school(ORG, "Everest School"), school(OTHER, "Janata")]);
    server.use(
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
