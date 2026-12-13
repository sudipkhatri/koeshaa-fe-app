import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { TodayPracticeActions } from "./components/TodayPracticeActions";

setupSignedInServer();

const IDEA = "00000000-0000-4000-8000-000000000001";

function firstMinute(options: { choices: string[] } | null) {
  return {
    items: [
      {
        idea_id: IDEA,
        question_id: "00000000-0000-4000-8000-000000000002",
        stem: "Which is ice?",
        options,
        kind: "mcq",
        revision: 1,
      },
    ],
  };
}

describe("first-minute question", () => {
  it("marks the idea seen when a choice is tapped", async () => {
    let seen = "";
    server.use(
      http.post(`${API}/api/v1/me/ideas/${IDEA}/guess-first-shown`, () => {
        seen = IDEA;
        return HttpResponse.json({ success: true, data: {}, meta: {} });
      }),
    );
    await renderSignedIn(
      <TodayPracticeActions set={null} firstMinute={firstMinute({ choices: ["Hot", "Cold"] })} />,
    );
    expect(await screen.findByText("Which is ice?")).toBeTruthy();
    expect(screen.getByText(/This choice is not saved yet/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mark first-minute seen" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Choose Hot" }));
    await waitFor(() => expect(seen).toBe(IDEA));
    expect(await screen.findByText("First-minute marked as seen.")).toBeTruthy();
  });

  it("shows the note and does not mark the idea seen when there are no choices", async () => {
    let seen = 0;
    server.use(
      http.post(`${API}/api/v1/me/ideas/${IDEA}/guess-first-shown`, () => {
        seen += 1;
        return HttpResponse.json({ success: true, data: {}, meta: {} });
      }),
    );
    await renderSignedIn(<TodayPracticeActions set={null} firstMinute={firstMinute(null)} />);
    expect(await screen.findByText(/This choice is not saved yet/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Choose Hot" })).toBeNull();
    expect(screen.getByRole("button", { name: "Mark first-minute seen" })).toBeTruthy();
    expect(seen).toBe(0);
  });
});
