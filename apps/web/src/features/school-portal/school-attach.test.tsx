import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ORG } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolStudentsScreen } from "./SchoolStudentsScreen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

function seatsHandlers() {
  return [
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
  ];
}

describe("attach existing student", () => {
  it("looks up, sends a code, then attaches", async () => {
    mockMeAndSchools();
    const lookupBodies: unknown[] = [];
    const codeBodies: unknown[] = [];
    const attachBodies: unknown[] = [];
    server.use(
      ...seatsHandlers(),
      http.post(
        `${API}/api/v1/organisations/${ORG}/students/attach/lookup`,
        async ({ request }) => {
          lookupBodies.push(await request.json());
          return ok({
            candidate_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1",
            masked_name: "A*** a",
            masked_contact: "+977 *** *** 12",
            grade_level: "Class 9",
          });
        },
      ),
      http.post(`${API}/api/v1/organisations/${ORG}/students/attach/codes`, async ({ request }) => {
        codeBodies.push(await request.json());
        return ok({ message: "sent" });
      }),
      http.post(`${API}/api/v1/organisations/${ORG}/students/attach`, async ({ request }) => {
        attachBodies.push(await request.json());
        return ok({
          user_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9S1",
          enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
        });
      }),
    );

    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    fireEvent.click(await screen.findByRole("button", { name: "Attach existing" }));
    const form = await screen.findByRole("form", { name: "Attach existing" });
    fireEvent.change(within(form).getByRole("textbox", { name: /^Name$/ }), {
      target: { value: "Asha Shrestha" },
    });
    fireEvent.change(within(form).getByLabelText(/^Date of birth$/), {
      target: { value: "2012-05-01" },
    });
    fireEvent.change(within(form).getByRole("textbox", { name: /Phone on their account/ }), {
      target: { value: "9800000012" },
    });
    fireEvent.submit(form);

    expect(await screen.findByText(/A\*\*\* a/)).toBeTruthy();
    expect(lookupBodies).toEqual([
      { name: "Asha Shrestha", date_of_birth: "2012-05-01", phone: "+9779800000012" },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    await waitFor(() =>
      expect(codeBodies).toEqual([{ candidate_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1" }]),
    );

    const confirm = await screen.findByRole("form", { name: "Attach to this school" });
    fireEvent.change(within(confirm).getByRole("textbox", { name: /Code they received/ }), {
      target: { value: "123456" },
    });
    fireEvent.change(within(confirm).getByRole("textbox", { name: /^Section$/ }), {
      target: { value: "A" },
    });
    fireEvent.submit(confirm);

    expect(await screen.findByText("Student attached")).toBeTruthy();
    expect(attachBodies).toEqual([
      {
        candidate_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1",
        code: "123456",
        section: "A",
      },
    ]);
  });

  it("keeps lookup values when offline", async () => {
    mockMeAndSchools();
    server.use(
      ...seatsHandlers(),
      http.post(`${API}/api/v1/organisations/${ORG}/students/attach/lookup`, () =>
        HttpResponse.error(),
      ),
    );
    renderSchool(<SchoolStudentsScreen organisationId={ORG} />);
    fireEvent.click(await screen.findByRole("button", { name: "Attach existing" }));
    const form = await screen.findByRole("form", { name: "Attach existing" });
    fireEvent.change(within(form).getByRole("textbox", { name: /^Name$/ }), {
      target: { value: "Asha" },
    });
    fireEvent.change(within(form).getByLabelText(/^Date of birth$/), {
      target: { value: "2012-05-01" },
    });
    fireEvent.change(within(form).getByRole("textbox", { name: /Phone on their account/ }), {
      target: { value: "9800000012" },
    });
    fireEvent.submit(form);
    expect(await within(form).findByRole("button", { name: "No connection" })).toBeTruthy();
    expect((within(form).getByRole("textbox", { name: /^Name$/ }) as HTMLInputElement).value).toBe(
      "Asha",
    );
  });
});
