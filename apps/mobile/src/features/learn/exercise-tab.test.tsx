import { screen } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { ExerciseTab } from "./components/ExerciseTab";

setupSignedInServer();

const CHAPTER = "01J9Z8Y7X6W5V4T3S2R1Q0P9C1";

describe("Exercise tab", () => {
  it("shows the model answer and that a self-mark cannot be saved yet", async () => {
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exercise`, () =>
        HttpResponse.json({
          success: true,
          data: {
            chapter_id: CHAPTER,
            items: [
              {
                book_number: "1",
                position: 1,
                question_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1",
                stem: "What is pressure?",
                model_answer: "Force per area",
              },
            ],
          },
          meta: {},
        }),
      ),
    );
    await renderSignedIn(<ExerciseTab chapterId={CHAPTER} />);
    expect(await screen.findByText("What is pressure?")).toBeTruthy();
    expect(screen.getByText("Force per area")).toBeTruthy();
    expect(
      screen.getByText("Saving your own mark needs a question revision from the server."),
    ).toBeTruthy();
  });
});
