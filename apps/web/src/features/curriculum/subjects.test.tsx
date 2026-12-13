import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";
import { SubjectsScreen } from "./SubjectsScreen";
import { useSubjectsTableStore } from "./subjects-table-store";

const GRADE_11 = "01J9Z8Y7X6W5V4T3S2R1Q0P9M7";
const GRADE_8 = "01J9Z8Y7X6W5V4T3S2R1Q0P9M8";
const STREAM = "01J9Z8Y7X6W5V4T3S2R1Q0P9M6";
const PHY = "01J9Z8Y7X6W5V4T3S2R1Q0P9L1";
const CHE = "01J9Z8Y7X6W5V4T3S2R1Q0P9L2";
const MAT = "01J9Z8Y7X6W5V4T3S2R1Q0P9L3";
const OLD = "01J9Z8Y7X6W5V4T3S2R1Q0P9L4";

const grades = [
  {
    id: GRADE_8,
    code: "8",
    name: "Class 8",
    sort_order: 8,
    has_streams: false,
    final_exam_name: "BLE",
    retired_at: null,
  },
  {
    id: GRADE_11,
    code: "11",
    name: "Class 11",
    sort_order: 11,
    has_streams: true,
    final_exam_name: "",
    retired_at: null,
  },
];

const streams = [{ id: STREAM, code: "sci", name: "Science", retired_at: null }];

const subjects = [
  {
    id: MAT,
    grade_level_id: GRADE_11,
    stream_id: STREAM,
    code: "mat11",
    name: "Mathematics",
    curriculum_order: 4,
    retired_at: null,
    in_pool: false,
    pool_kind: null,
    availability: "available",
  },
  {
    id: PHY,
    grade_level_id: GRADE_11,
    stream_id: STREAM,
    code: "phy11",
    name: "Physics",
    curriculum_order: 1,
    retired_at: null,
    in_pool: true,
    pool_kind: "compulsory",
    availability: "available",
  },
  {
    id: CHE,
    grade_level_id: GRADE_11,
    stream_id: STREAM,
    code: "che11",
    name: "Chemistry",
    curriculum_order: 2,
    retired_at: null,
    in_pool: true,
    pool_kind: "optional",
    availability: "partial",
  },
];

const retiredSubject = {
  id: OLD,
  grade_level_id: GRADE_11,
  stream_id: STREAM,
  code: "old11",
  name: "Old Science",
  curriculum_order: 9,
  retired_at: "2026-09-01T04:00:00Z",
  in_pool: false,
  pool_kind: null,
  availability: "coming_soon",
};

function listed(data: unknown[], total = Array.isArray(data) ? data.length : 0) {
  return HttpResponse.json({
    success: true,
    data,
    meta: { pagination: { limit: 20, offset: 0, total } },
  });
}

function ok(data: unknown) {
  return HttpResponse.json({ success: true, data });
}

function mockSubjects(list: unknown[] = subjects) {
  server.use(
    http.get(`${API}/api/v1/curriculum/grade-levels`, () => listed(grades)),
    http.get(`${API}/api/v1/curriculum/streams`, () => listed(streams)),
    http.get(`${API}/api/v1/curriculum/subjects`, ({ request }) => {
      const retired = new URL(request.url).searchParams.get("retired");
      if (retired === "false") return listed(list);
      return listed([...list, retiredSubject]);
    }),
    http.get(`${API}/api/v1/curriculum/availability`, () =>
      listed([
        { grade_level_id: GRADE_11, subject_id: PHY, status: "available", expected_on: null },
        { grade_level_id: GRADE_11, subject_id: CHE, status: "partial", expected_on: null },
      ]),
    ),
  );
}

describe("admin subjects", () => {
  beforeEach(() => useSubjectsTableStore.getState().reset());

  it("lists subjects using in_pool from the subject row", async () => {
    mockSubjects();
    renderAdmin(<SubjectsScreen />);
    expect(await screen.findByRole("heading", { name: "Subjects" })).toBeTruthy();
    expect(await screen.findByText("Physics")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text.indexOf("Physics")).toBeLessThan(text.indexOf("Chemistry"));
    expect(text.indexOf("Chemistry")).toBeLessThan(text.indexOf("Mathematics"));
    expect(screen.getByText("phy11")).toBeTruthy();
    expect(screen.getByText("Compulsory")).toBeTruthy();
    expect(screen.getByText("Optional")).toBeTruthy();
    expect(within(screen.getByRole("table")).getByText("Not in the pool")).toBeTruthy();
    expect(screen.getAllByText("Available").length).toBeGreaterThan(0);
    expect(screen.getByText("Partly ready")).toBeTruthy();
    expect(screen.getByText("1–3 of 3")).toBeTruthy();
    expect(screen.queryByText(/cannot be changed or removed once it exists/)).toBeNull();
    expect(screen.queryByText("Old Science")).toBeNull();
  });

  it("asks the server for subjects in the pool only", async () => {
    const seen: (string | null)[] = [];
    mockSubjects();
    server.use(
      http.get(`${API}/api/v1/curriculum/subjects`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get("in_pool"));
        return HttpResponse.json({ success: true, data: [] });
      }),
    );
    renderAdmin(<SubjectsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "In the pool" }));
    await waitFor(() => expect(seen).toContain("true"));
    fireEvent.click(screen.getByRole("button", { name: "Not in the pool" }));
    await waitFor(() => expect(seen).toContain("false"));
  });

  it("shows retired subjects when the toggle is on", async () => {
    mockSubjects();
    renderAdmin(<SubjectsScreen />);
    expect(await screen.findByText("Physics")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Show retired" }));
    expect(await screen.findByText("Old Science")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bring back" })).toBeTruthy();
  });

  it("retires a subject from the row", async () => {
    mockSubjects();
    let called = false;
    server.use(
      http.post(`${API}/api/v1/curriculum/subjects/${PHY}/retire`, () => {
        called = true;
        return ok({
          ...subjects.find((item) => item.id === PHY),
          retired_at: "2026-10-01T04:00:00Z",
        });
      }),
    );
    renderAdmin(<SubjectsScreen />);
    const retire = await screen.findAllByRole("button", { name: "Retire" });
    const first = retire[0];
    if (!first) throw new Error("missing retire");
    fireEvent.click(first);
    await waitFor(() => expect(called).toBe(true));
  });

  it("edits name and order without sending code", async () => {
    mockSubjects();
    let body: unknown;
    server.use(
      http.patch(`${API}/api/v1/curriculum/subjects/${CHE}`, async ({ request }) => {
        body = await request.json();
        return ok({
          ...subjects.find((item) => item.id === CHE),
          name: "Chem",
          curriculum_order: 5,
        });
      }),
    );
    renderAdmin(<SubjectsScreen />);
    const chemistryRow = (await screen.findByText("Chemistry")).closest("tr");
    if (!chemistryRow) throw new Error("missing Chemistry row");
    fireEvent.click(within(chemistryRow).getByRole("button", { name: "Edit" }));
    const form = await screen.findByRole("dialog", { name: "Edit subject" });
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Chem" } });
    fireEvent.change(within(form).getByLabelText("Order"), { target: { value: "5" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(body).toEqual({ name: "Chem", curriculum_order: 5 }));
  });

  it("saves readiness for the subject chosen with Change", async () => {
    let body: unknown;
    mockSubjects();
    server.use(
      http.put(`${API}/api/v1/curriculum/availability/${GRADE_11}/${CHE}`, async ({ request }) => {
        body = await request.json();
        return listed([]);
      }),
    );
    renderAdmin(<SubjectsScreen />);
    const change = await screen.findAllByRole("button", { name: "Change" });
    const chemistry = change[1];
    if (!chemistry) throw new Error("Chemistry has no Change button");
    fireEvent.click(chemistry);
    expect(
      await screen.findByRole("heading", { name: "Ready for students — Chemistry" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Available" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(body).toEqual({ status: "available", expected_on: null }));
  });

  it("drops a typed expected date when the subject is available", async () => {
    let body: unknown;
    mockSubjects();
    server.use(
      http.put(`${API}/api/v1/curriculum/availability/${GRADE_11}/${CHE}`, async ({ request }) => {
        body = await request.json();
        return listed([]);
      }),
    );
    renderAdmin(<SubjectsScreen />);
    const change = await screen.findAllByRole("button", { name: "Change" });
    fireEvent.click(change[1]!);
    await screen.findByRole("heading", { name: "Ready for students — Chemistry" });
    fireEvent.change(screen.getByLabelText("Expected"), { target: { value: "2027-04-01" } });
    fireEvent.click(screen.getByRole("radio", { name: "Available" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(body).toEqual({ status: "available", expected_on: null }));
  });

  it("asks before creating a subject, and keeps the typed name when offline", async () => {
    let body: unknown;
    mockSubjects();
    server.use(
      http.post(`${API}/api/v1/curriculum/subjects`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.error();
      }),
    );
    renderAdmin(<SubjectsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a subject" }));
    const form = await screen.findByRole("dialog", { name: "Add a subject" });
    fireEvent.click(within(form).getByRole("button", { name: "Add a subject" }));
    expect(await within(form).findByText("Enter a name.")).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Biology" } });
    fireEvent.change(within(form).getByLabelText("Code"), { target: { value: "bio11" } });
    fireEvent.change(within(form).getByLabelText("Order"), { target: { value: "3" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add a subject" }));
    expect(
      await within(form).findByText("Add Biology? The code cannot be changed afterwards."),
    ).toBeTruthy();
    expect(body).toBeUndefined();
    fireEvent.click(within(form).getByRole("button", { name: "Add it" }));
    await waitFor(() =>
      expect(body).toEqual({
        grade_level_id: GRADE_11,
        stream_id: STREAM,
        code: "bio11",
        name: "Biology",
        curriculum_order: 3,
      }),
    );
    expect(within(form).getByLabelText("Name")).toHaveProperty("value", "Biology");
    expect(within(form).getByRole("button", { name: "No connection" })).toBeTruthy();
  });

  it("shows an empty list", async () => {
    mockSubjects([]);
    renderAdmin(<SubjectsScreen />);
    expect(await screen.findByRole("heading", { name: "No subjects" })).toBeTruthy();
  });

  it("shows no connection when the list cannot be loaded", async () => {
    mockSubjects();
    server.use(http.get(`${API}/api/v1/curriculum/subjects`, () => HttpResponse.error()));
    renderAdmin(<SubjectsScreen />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("shows that the list is forbidden", async () => {
    mockSubjects();
    server.use(
      http.get(`${API}/api/v1/curriculum/subjects`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderAdmin(<SubjectsScreen />);
    expect(await screen.findByRole("heading", { name: "You cannot do this." })).toBeTruthy();
  });
});
