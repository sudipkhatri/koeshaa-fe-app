import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";

import { DemoSetsScreen } from "./DemoSetsScreen";

const GRADE = "01J9Z8Y7X6W5V4T3S2R1Q0P9G9";
const NEW_QUESTION = "01J9Z8Y7X6W5V4T3S2R1Q0P9ZZ";

function questionId(index: number) {
  return `01J9Z8Y7X6W5V4T3S2R1Q0P9${String(index).padStart(2, "0")}`;
}

function demoQuestions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: questionId(index),
    kind: "single_choice",
    stem: `Question ${index + 1}`,
    options: null,
    marks: null,
    language: "en",
    revision: 1,
  }));
}

function mockDemoSet(count: number) {
  server.use(
    http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
      HttpResponse.json({
        success: true,
        data: [
          {
            id: GRADE,
            code: "10",
            name: "Class 10",
            sort_order: 10,
            has_streams: false,
            final_exam_name: "SEE",
          },
        ],
        meta: { pagination: { limit: 100, offset: 0, total: 1 } },
      }),
    ),
    http.get(`${API}/api/v1/catalog/grade-levels/10/demo`, () =>
      HttpResponse.json({
        success: true,
        data: { grade_level_id: GRADE, questions: demoQuestions(count) },
      }),
    ),
  );
}

async function openClass() {
  renderAdmin(<DemoSetsScreen />);
  fireEvent.click(await screen.findByLabelText("Class"));
  fireEvent.click(await screen.findByRole("option", { name: "Class 10" }));
  await screen.findByRole("heading", { name: "Demo set for Class 10" });
}

describe("admin demo sets", () => {
  it("edits the current set and replaces it", async () => {
    const sent: unknown[] = [];
    mockDemoSet(15);
    server.use(
      http.put(`${API}/api/v1/content/demo-sets/${GRADE}`, async ({ request }) => {
        const body = (await request.json()) as { question_ids: string[] };
        sent.push(body);
        return HttpResponse.json({
          success: true,
          data: { grade_level_id: GRADE, question_ids: body.question_ids },
        });
      }),
    );
    await openClass();
    expect(screen.getByText("Question 1")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Remove Question 1" }));
    fireEvent.change(screen.getByLabelText("Question id"), {
      target: { value: NEW_QUESTION.toLowerCase() },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText(`Question ${NEW_QUESTION}`)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Replace the demo set" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    const ids = (sent[0] as { question_ids: string[] }).question_ids;
    expect(ids).toHaveLength(15);
    expect(ids).not.toContain(questionId(0));
    expect(ids.at(-1)).toBe(NEW_QUESTION);
    expect(await screen.findByText(/Saved/)).toBeTruthy();
  });

  it("refuses an invalid or repeated question id", async () => {
    mockDemoSet(15);
    await openClass();
    const input = screen.getByLabelText("Question id");
    fireEvent.change(input, { target: { value: "not-an-id" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Enter a valid id.")).toBeTruthy();

    fireEvent.change(input, { target: { value: questionId(3) } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getAllByText(/already in the set/).length).toBeGreaterThan(0);
  });

  it("cannot save a set below the minimum", async () => {
    mockDemoSet(0);
    await openClass();
    expect(screen.getByText(/no demo questions yet/)).toBeTruthy();
    expect(screen.getByText(/reach the minimum/)).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Replace the demo set" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("keeps the edited set when saving has no connection", async () => {
    mockDemoSet(16);
    server.use(http.put(`${API}/api/v1/content/demo-sets/${GRADE}`, () => HttpResponse.error()));
    await openClass();
    fireEvent.click(screen.getByRole("button", { name: "Remove Question 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Replace the demo set" }));
    expect(await screen.findByRole("button", { name: "No connection" })).toBeTruthy();
    expect(screen.queryByText("Question 2")).toBeNull();
    expect(screen.getByText("Question 16")).toBeTruthy();
  });
});
