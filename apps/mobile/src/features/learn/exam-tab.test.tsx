import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API, errorBody } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { ExamTab } from "./components/ExamTab";

setupSignedInServer();

const CHAPTER = "01J9Z8Y7X6W5V4T3S2R1Q0P9C1";
const IDEA = "01J9Z8Y7X6W5V4T3S2R1Q0P9D1";

const examBody = (stamped = false) =>
  HttpResponse.json({
    success: true,
    data: {
      chapter_id: CHAPTER,
      meter: [{ tier: "basic", learnt: 3, total: 5, missing: 2 }],
      check: null,
      test: {
        id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
        title: "Fractions test",
        question_count: 20,
        pass_score: 60,
        best_score: 72,
      },
      best_test_score: 72,
      stamped,
      most_asked: [
        {
          idea_id: IDEA,
          statement: "Add fractions with a common base",
          times_asked: 4,
          years: [2079, 2080],
          learnt: true,
        },
      ],
    },
    meta: {},
  });

describe("Exam tab", () => {
  it("shows what is missing, the test and the most asked ideas", async () => {
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () => examBody()),
      http.get(`${API}/api/v1/me/ideas/${IDEA}/exam-years`, () =>
        HttpResponse.json({ success: true, data: { years: [2078, 2079, 2080] }, meta: {} }),
      ),
    );
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    expect(await screen.findByText("3 of 5 learnt · 2 missing")).toBeTruthy();
    expect(screen.getByText("Fractions test")).toBeTruthy();
    expect(
      screen.getByText("Starting this check needs the question list from the server."),
    ).toBeTruthy();
    expect(screen.getByText("Add fractions with a common base")).toBeTruthy();
    expect(await screen.findByText(/2078/)).toBeTruthy();
    expect(screen.queryByText(/Exam ready/)).toBeNull();
  });

  it("shows the stamp when the chapter is exam ready", async () => {
    server.use(http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () => examBody(true)));
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    expect(await screen.findByText(/Exam ready/)).toBeTruthy();
  });

  it("saves and removes an idea", async () => {
    const saved = jest.fn();
    const removed = jest.fn();
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () => examBody()),
      http.put(`${API}/api/v1/me/saved-items`, async ({ request }) => {
        saved(await request.json());
        return HttpResponse.json({ success: true, data: {}, meta: {} });
      }),
      http.delete(`${API}/api/v1/me/saved-items/idea/${IDEA}`, () => {
        removed();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    await fireEvent.press(await screen.findByLabelText(/Save the idea/));
    await waitFor(() => expect(saved).toHaveBeenCalledWith({ item_type: "idea", item_id: IDEA }));
    await fireEvent.press(await screen.findByLabelText(/Remove from saved/));
    await waitFor(() => expect(removed).toHaveBeenCalled());
  });

  it("rolls back the save and tells the student when it fails", async () => {
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () => examBody()),
      http.put(`${API}/api/v1/me/saved-items`, () =>
        HttpResponse.json(errorBody("HTTP_500"), { status: 500 }),
      ),
    );
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    await fireEvent.press(await screen.findByLabelText(/Save the idea/));
    expect(await screen.findByText("Could not save. Try again.")).toBeTruthy();
    expect(screen.getByLabelText(/Save the idea/)).toBeTruthy();
  });

  it("shows an error when the exam cannot load", async () => {
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () =>
        HttpResponse.json(errorBody("HTTP_500"), { status: 500 }),
      ),
    );
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    expect(await screen.findByText("Oops, that was on us")).toBeTruthy();
  });

  it("shows no connection", async () => {
    server.use(http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exam`, () => HttpResponse.error()));
    await renderSignedIn(<ExamTab chapterId={CHAPTER} />);
    expect(await screen.findByText("No connection")).toBeTruthy();
  });
});
