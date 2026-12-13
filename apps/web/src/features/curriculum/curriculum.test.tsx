import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";
import { CurriculumScreen } from "./CurriculumScreen";
import { GradesScreen } from "./GradesScreen";
import { StreamsScreen } from "./StreamsScreen";
import { useGradesTableStore } from "./grades-table-store";
import { useYearsTableStore } from "./years-table-store";

const CURRENT = "01J9Z8Y7X6W5V4T3S2R1Q0P9N3";
const NEXT = "01J9Z8Y7X6W5V4T3S2R1Q0P9N2";
const PAST = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";
const GRADE_8 = "01J9Z8Y7X6W5V4T3S2R1Q0P9M8";
const GRADE_11 = "01J9Z8Y7X6W5V4T3S2R1Q0P9M7";
const GRADE_13 = "01J9Z8Y7X6W5V4T3S2R1Q0P9M5";
const STREAM = "01J9Z8Y7X6W5V4T3S2R1Q0P9M6";

function ok(data: unknown) {
  return HttpResponse.json({ success: true, data });
}

const years = [
  {
    id: PAST,
    label: "2082",
    starts_on: "2025-04-14",
    ends_on: "2026-04-13",
    is_current: false,
  },
  {
    id: NEXT,
    label: "2084",
    starts_on: "2027-04-14",
    ends_on: "2028-04-12",
    is_current: false,
  },
  {
    id: CURRENT,
    label: "2083",
    starts_on: "2026-04-14",
    ends_on: "2027-04-13",
    is_current: true,
  },
];

const activeGrades = [
  {
    id: GRADE_11,
    code: "11",
    name: "Class 11",
    sort_order: 11,
    has_streams: true,
    final_exam_name: "",
    retired_at: null,
  },
  {
    id: GRADE_8,
    code: "8",
    name: "Class 8",
    sort_order: 8,
    has_streams: false,
    final_exam_name: "BLE",
    retired_at: null,
  },
];

const retiredGrade = {
  id: GRADE_13,
  code: "c13",
  name: "Class 13 (bridge)",
  sort_order: 13,
  has_streams: true,
  final_exam_name: "",
  retired_at: "2026-10-19T04:00:00Z",
};

const streams = [{ id: STREAM, code: "sci", name: "Science", retired_at: null }];

function mockCurriculum(list: unknown[] = years, grades: unknown[] = activeGrades) {
  server.use(
    http.get(`${API}/api/v1/curriculum/academic-years`, () => ok(list)),
    http.get(`${API}/api/v1/curriculum/grade-levels`, ({ request }) => {
      const include = new URL(request.url).searchParams.get("include_retired");
      if (include === "true") return ok([...grades, retiredGrade]);
      return ok(grades);
    }),
    http.get(`${API}/api/v1/curriculum/streams`, () => ok(streams)),
  );
}

describe("admin curriculum", () => {
  beforeEach(() => {
    useGradesTableStore.getState().reset();
    useYearsTableStore.getState().reset();
  });

  it("shows the current year first and works out next and past from the dates", async () => {
    mockCurriculum();
    renderAdmin(<CurriculumScreen />);
    expect(await screen.findByRole("heading", { name: "Academic years" })).toBeTruthy();
    expect(await screen.findByText("Current")).toBeTruthy();
    expect(within(screen.getByRole("table")).getByText("Next")).toBeTruthy();
    expect(screen.getByText("Past")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text.indexOf("2083")).toBeLessThan(text.indexOf("2084"));
    expect(text.indexOf("2084")).toBeLessThan(text.indexOf("2082"));
  });

  it("lists grades in order with their streams and final exams", async () => {
    mockCurriculum();
    renderAdmin(<GradesScreen />);
    expect(await screen.findByRole("heading", { name: "Grade levels" })).toBeTruthy();
    expect(await screen.findByText("Class 8")).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text.indexOf("Class 8")).toBeLessThan(text.indexOf("Class 11"));
    expect(screen.getByText("Yes")).toBeTruthy();
    expect(screen.getByText("No")).toBeTruthy();
    expect(screen.getByText("BLE")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.queryByText(/Retire stamps retired_at/)).toBeNull();
  });

  it("lists streams on their own page", async () => {
    mockCurriculum();
    renderAdmin(<StreamsScreen />);
    expect(await screen.findByRole("heading", { name: "Streams" })).toBeTruthy();
    expect(await screen.findByText("Science")).toBeTruthy();
    expect(screen.getByText("sci")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: /Stream/ })).toBeTruthy();
    const toolbar = screen.getByRole("button", { name: "Add a stream" }).parentElement!;
    const buttons = within(toolbar)
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(buttons.indexOf("Add a stream")).toBe(buttons.indexOf("Export") - 1);
  });

  it("hides retired grades until Show retired is checked", async () => {
    mockCurriculum();
    renderAdmin(<GradesScreen />);
    expect(await screen.findByText("Class 8")).toBeTruthy();
    expect(screen.queryByText("Class 13 (bridge)")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Show retired" }));
    expect(await screen.findByText("Class 13 (bridge)")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bring back" })).toBeTruthy();
  });

  it("creates a grade with a lowercase code", async () => {
    mockCurriculum();
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/curriculum/grade-levels`, async ({ request }) => {
        body = await request.json();
        return ok({
          id: "01J9Z8Y7X6W5V4T3S2R1Q0P9M4",
          code: "c9",
          name: "Class 9",
          sort_order: 9,
          has_streams: false,
          final_exam_name: "SEE",
          retired_at: null,
        });
      }),
    );
    renderAdmin(<GradesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a grade" }));
    const form = screen.getByRole("dialog", { name: "Add a grade" });
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Class 9" } });
    fireEvent.change(within(form).getByLabelText("Code"), { target: { value: "C9" } });
    fireEvent.change(within(form).getByLabelText("Order"), { target: { value: "9" } });
    fireEvent.change(within(form).getByLabelText("Final exam"), { target: { value: "SEE" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add a grade" }));
    expect(await within(form).findByText(/lowercase letters/)).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("Code"), { target: { value: "c9" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add a grade" }));
    await waitFor(() =>
      expect(body).toEqual({
        code: "c9",
        name: "Class 9",
        sort_order: 9,
        has_streams: false,
        final_exam_name: "SEE",
      }),
    );
  });

  it("retires a grade from the row", async () => {
    mockCurriculum();
    let called = false;
    server.use(
      http.post(`${API}/api/v1/curriculum/grade-levels/${GRADE_8}/retire`, () => {
        called = true;
        return ok({ ...activeGrades[1], retired_at: "2026-11-01T04:00:00Z" });
      }),
    );
    renderAdmin(<GradesScreen />);
    const retire = await screen.findAllByRole("button", { name: "Retire" });
    const first = retire[0];
    if (!first) throw new Error("missing retire");
    fireEvent.click(first);
    await waitFor(() => expect(called).toBe(true));
  });

  it("keeps delete behind edit with a warning", async () => {
    mockCurriculum();
    let deleted = false;
    server.use(
      http.delete(`${API}/api/v1/curriculum/grade-levels/${GRADE_8}`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderAdmin(<GradesScreen />);
    const edit = await screen.findAllByRole("button", { name: "Edit" });
    const gradeEdit = edit.find((button) => button.closest("tr")?.textContent?.includes("Class 8"));
    if (!gradeEdit) throw new Error("missing Class 8 edit");
    fireEvent.click(gradeEdit);
    const form = await screen.findByRole("dialog", { name: "Edit grade" });
    expect(within(form).getByText(/console cannot tell/)).toBeTruthy();
    expect(deleted).toBe(false);
    fireEvent.click(within(form).getByRole("button", { name: "Delete this grade" }));
    fireEvent.click(within(form).getByRole("button", { name: "Delete grade" }));
    await waitFor(() => expect(deleted).toBe(true));
  });

  it("asks before making a year current", async () => {
    mockCurriculum();
    let called = false;
    server.use(
      http.post(`${API}/api/v1/curriculum/academic-years/${NEXT}/current`, () => {
        called = true;
        return ok(years[1]);
      }),
    );
    renderAdmin(<CurriculumScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Make current" }));
    expect(screen.getByText(/2084 becomes the only current year/)).toBeTruthy();
    expect(called).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Make it current" }));
    await waitFor(() => expect(called).toBe(true));
  });

  it("asks for a year, then creates it", async () => {
    mockCurriculum([]);
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/curriculum/academic-years`, async ({ request }) => {
        body = await request.json();
        return ok({
          id: CURRENT,
          label: "2085",
          starts_on: "2028-04-13",
          ends_on: "2029-04-13",
          is_current: false,
        });
      }),
    );
    renderAdmin(<CurriculumScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a year" }));
    const form = screen.getByRole("dialog", { name: "Add a year" });
    fireEvent.click(within(form).getByRole("button", { name: "Add a year" }));
    expect(await within(form).findByText("Enter a name.")).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("Year"), { target: { value: "2085" } });
    fireEvent.change(within(form).getByLabelText("Starts"), { target: { value: "2028-04-13" } });
    fireEvent.change(within(form).getByLabelText("Ends"), { target: { value: "2029-04-13" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add a year" }));
    await waitFor(() =>
      expect(body).toEqual({
        label: "2085",
        starts_on: "2028-04-13",
        ends_on: "2029-04-13",
        is_current: false,
      }),
    );
  });

  it("saves edited dates", async () => {
    mockCurriculum();
    let body: unknown;
    server.use(
      http.patch(`${API}/api/v1/curriculum/academic-years/${CURRENT}`, async ({ request }) => {
        body = await request.json();
        return ok({ ...years[2], ends_on: "2027-04-20" });
      }),
    );
    renderAdmin(<CurriculumScreen />);
    const edit = await screen.findAllByRole("button", { name: "Edit dates" });
    const first = edit[0];
    if (!first) throw new Error("missing edit");
    fireEvent.click(first);
    const form = screen.getByRole("dialog", { name: "Edit dates" });
    fireEvent.change(within(form).getByLabelText("Ends"), { target: { value: "2027-04-20" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(body).toEqual({
        label: "2083",
        starts_on: "2026-04-14",
        ends_on: "2027-04-20",
      }),
    );
  });

  it("says when there are no years", async () => {
    mockCurriculum([]);
    renderAdmin(<CurriculumScreen />);
    expect(await screen.findByRole("heading", { name: "No academic years" })).toBeTruthy();
  });

  it("says there is no connection when years cannot load", async () => {
    mockCurriculum();
    server.use(http.get(`${API}/api/v1/curriculum/academic-years`, () => HttpResponse.error()));
    renderAdmin(<CurriculumScreen />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("says you cannot do this when years are forbidden", async () => {
    mockCurriculum();
    server.use(
      http.get(`${API}/api/v1/curriculum/academic-years`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderAdmin(<CurriculumScreen />);
    expect(await screen.findByRole("heading", { name: "You cannot do this." })).toBeTruthy();
  });
});
