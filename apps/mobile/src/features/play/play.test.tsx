import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API, errorBody } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { DemoRunScreen } from "./DemoRunScreen";
import { PlayScreen } from "./PlayScreen";

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
}));

setupSignedInServer();

const Q1 = "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1";
const Q2 = "01J9Z8Y7X6W5V4T3S2R1Q0P9Q2";

const demoBody = (questions: unknown[]) =>
  HttpResponse.json({
    success: true,
    data: { grade_level_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9G1", questions },
    meta: {},
  });

const twoQuestions = [
  {
    id: Q1,
    kind: "single",
    stem: "2 + 2?",
    options: { choices: ["3", "4"] },
    marks: "1",
    language: "en",
    revision: 1,
  },
  {
    id: Q2,
    kind: "multi",
    stem: "Pick the even numbers",
    options: { choices: ["2", "3", "6"] },
    marks: "1",
    language: "en",
    revision: 1,
  },
  {
    id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Q3",
    kind: "written",
    stem: "Explain",
    options: null,
    marks: "2",
    language: "en",
    revision: 1,
  },
];

describe("Play tab", () => {
  it("offers the demo with the playable question count", async () => {
    server.use(http.get(`${API}/api/v1/me/play/demo`, () => demoBody(twoQuestions)));
    await renderSignedIn(<PlayScreen />);
    expect(await screen.findByText(/^2 quick questions/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Try the demo"));
    expect(routerMock.push).toHaveBeenCalledWith("/play/demo");
  });

  it("says the class is coming soon when there is nothing to play", async () => {
    server.use(http.get(`${API}/api/v1/me/play/demo`, () => demoBody([])));
    await renderSignedIn(<PlayScreen />);
    expect(await screen.findByText("Your class is coming soon")).toBeTruthy();
  });

  it("shows no connection", async () => {
    server.use(http.get(`${API}/api/v1/me/play/demo`, () => HttpResponse.error()));
    await renderSignedIn(<PlayScreen />);
    expect(await screen.findByText("No connection")).toBeTruthy();
  });
});

describe("Demo run", () => {
  async function answerBoth() {
    await renderSignedIn(<DemoRunScreen />);
    expect(await screen.findByText("Question 1 of 2")).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "4" }));
    await fireEvent.press(screen.getByText("Next"));
    await fireEvent.press(screen.getByRole("checkbox", { name: "6" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "2" }));
    await fireEvent.press(screen.getByText("Finish"));
  }

  it("sends the answers and shows the score", async () => {
    const sent = jest.fn();
    server.use(
      http.get(`${API}/api/v1/me/play/demo`, () => demoBody(twoQuestions)),
      http.post(`${API}/api/v1/me/play/sessions`, async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json(
          {
            success: true,
            data: {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9S1",
              mode: "demo",
              score: 1,
              total: 2,
              results: [
                { question_id: Q1, is_correct: true },
                { question_id: Q2, is_correct: false },
              ],
            },
            meta: {},
          },
          { status: 201 },
        );
      }),
    );
    await answerBoth();
    await fireEvent.press(await screen.findByText("See my score"));
    expect(await screen.findByText("You got 1 of 2")).toBeTruthy();
    expect(screen.getByLabelText("Not right: Pick the even numbers")).toBeTruthy();
    const body = sent.mock.calls[0]?.[0] as {
      mode: string;
      answers: { question_id: string; choice: string[] }[];
    };
    expect(body.mode).toBe("demo");
    expect(body.answers.map((answer) => [answer.question_id, answer.choice])).toEqual([
      [Q1, ["1"]],
      [Q2, ["0", "2"]],
    ]);
  });

  it("keeps the answers when saving fails and lets the student try again", async () => {
    const sent = jest.fn();
    server.use(
      http.get(`${API}/api/v1/me/play/demo`, () => demoBody(twoQuestions)),
      http.post(`${API}/api/v1/me/play/sessions`, () => {
        sent();
        return HttpResponse.json(errorBody("HTTP_500"), { status: 500 });
      }),
    );
    await answerBoth();
    await fireEvent.press(await screen.findByText("See my score"));
    expect(await screen.findByText(/Your answers are kept/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Try again"));
    await waitFor(() => expect(sent).toHaveBeenCalledTimes(2));
  });
});
