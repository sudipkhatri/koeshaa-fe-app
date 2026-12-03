import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ORG } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolStudentsScreen } from "./SchoolStudentsScreen";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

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
