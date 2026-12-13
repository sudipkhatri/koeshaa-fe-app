import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { LEAD_ID, renderAdmin } from "@/test/admin-test-utils";
import { mockMeAndSchools, school } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolShellStub } from "./SchoolApp";
import { SchoolChangeRequestsScreen } from "./SchoolChangeRequestsScreen";

const ORG = LEAD_ID;
const REQUEST = "01J9Z8Y7X6W5V4T3S2R1Q0P9R1";
const STUDENT = "01J9Z8Y7X6W5V4T3S2R1Q0P9S1";
const DECIDER = "01J9Z8Y7X6W5V4T3S2R1Q0P9W1";
const REQUESTS_URL = `${API}/api/v1/organisations/${ORG}/enrollment-change-requests`;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => `/school/${ORG}/change-requests`,
  useParams: () => ({ organisationId: ORG }),
}));

function listed(data: unknown[], total = data.length) {
  return HttpResponse.json({
    success: true,
    data,
    meta: { pagination: { limit: 20, offset: 0, total } },
  });
}

function requestRow(overrides: Record<string, unknown> = {}) {
  return {
    id: REQUEST,
    enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
    student_id: STUDENT,
    type: "change_class",
    reason_code: "school_change",
    reason_text: "Moved from Pokhara.",
    proposed: { grade_level_id: null, stream_id: null, optional_subject_ids: null },
    route_to: "school",
    routed_to_organisation_id: ORG,
    status: "submitted",
    decided_by: null,
    decided_at: null,
    decision_note: null,
    created_at: "2026-10-22T04:15:00Z",
    ...overrides,
  };
}

function mockSchool(items: unknown[]) {
  server.use(
    http.get(`${API}/api/v1/curriculum/grade-levels`, () => listed([])),
    http.get(`${API}/api/v1/curriculum/streams`, () => listed([])),
    http.get(`${API}/api/v1/curriculum/subjects`, () => listed([])),
    http.get(`${API}/api/v1/organisations/${ORG}/students/${STUDENT}`, () =>
      HttpResponse.json({
        success: true,
        data: {
          user_id: STUDENT,
          enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
          name: "Sabina Khadka",
          grade_level_id: null,
          grade_level: null,
          section: null,
          added_at: "2026-01-01T00:00:00Z",
          parent_phone: null,
          pending_links: [],
        },
      }),
    ),
    http.get(`${API}/api/v1/organisations/${ORG}/members`, () =>
      HttpResponse.json({
        success: true,
        data: [
          {
            user_id: DECIDER,
            name: "Bina Karki",
            roles: ["school_admin"],
            title: null,
            joined_at: "2026-01-01T00:00:00Z",
          },
        ],
        meta: { pagination: { next_cursor: null } },
      }),
    ),
    http.get(REQUESTS_URL, ({ request }) => {
      const status = new URL(request.url).searchParams.get("status");
      const page = status
        ? items.filter((item) => (item as { status: string }).status === status)
        : items;
      return listed(page);
    }),
  );
}

function renderScreen() {
  mockMeAndSchools([school(ORG)]);
  return renderAdmin(
    <SchoolShellStub>
      <SchoolChangeRequestsScreen organisationId={ORG} />
    </SchoolShellStub>,
  );
}

describe("school change requests", () => {
  it("lists a routed request and approves it through the school endpoint", async () => {
    const decisions: unknown[] = [];
    mockSchool([requestRow()]);
    server.use(
      http.post(`${REQUESTS_URL}/${REQUEST}/decision`, async ({ request }) => {
        decisions.push(await request.json());
        return HttpResponse.json({ success: true, data: requestRow({ status: "approved" }) });
      }),
    );
    renderScreen();

    expect(await screen.findByRole("heading", { name: "Change requests" })).toBeTruthy();
    const student = await screen.findByRole("link", { name: "Sabina Khadka" });
    expect(student.getAttribute("href")).toBe(`/school/${ORG}/students/${STUDENT}`);
    expect(screen.getByText("School change")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Sent to/ })).toBeNull();

    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Welcome" } });
    fireEvent.click(screen.getByRole("button", { name: "Approve the change" }));
    await waitFor(() => expect(decisions).toEqual([{ decision: "approved", note: "Welcome" }]));
  });

  it("names the staff member who decided", async () => {
    mockSchool([
      requestRow({
        status: "refused",
        decided_by: DECIDER,
        decided_at: "2026-10-23T04:15:00Z",
        decision_note: "No seats in Class 9.",
      }),
    ]);
    renderScreen();
    fireEvent.click(await screen.findByLabelText("Status"));
    fireEvent.click(await screen.findByRole("option", { name: "Refused" }));
    expect(await screen.findByText(/Refused by Bina Karki/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve the change" })).toBeNull();
  });

  it("keeps the note when the decision cannot be sent", async () => {
    mockSchool([requestRow()]);
    server.use(http.post(`${REQUESTS_URL}/${REQUEST}/decision`, () => HttpResponse.error()));
    renderScreen();
    await screen.findByRole("link", { name: "Sabina Khadka" });
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Welcome" } });
    fireEvent.click(screen.getByRole("button", { name: "Approve the change" }));
    expect(await screen.findAllByRole("button", { name: "No connection" })).not.toHaveLength(0);
    expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe("Welcome");
  });

  it("shows an empty queue", async () => {
    mockSchool([]);
    renderScreen();
    expect(await screen.findByRole("heading", { name: "No change requests" })).toBeTruthy();
  });

  it("shows that the school cannot decide requests", async () => {
    mockSchool([]);
    server.use(
      http.get(REQUESTS_URL, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderScreen();
    expect(await screen.findByRole("heading", { name: "Access denied" })).toBeTruthy();
  });
});
