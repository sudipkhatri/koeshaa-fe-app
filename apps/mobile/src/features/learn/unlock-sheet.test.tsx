import { screen } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { UnlockSheet } from "./components/UnlockSheet";

setupSignedInServer();

const access = (plan: "free" | "paid", chapters: number) =>
  HttpResponse.json({
    success: true,
    data: {
      plan_state: plan,
      enrollment_id: "e1",
      grade: "c7",
      stream: null,
      open_chapters: Array.from({ length: chapters }, (_, index) => ({
        subject_id: "s1",
        subject_code: "mathematics",
        chapter_id: `01J9Z8Y7X6W5V4T3S2R1Q0P9C${index}`,
        number: index + 1,
        name: `Chapter ${index + 1}`,
      })),
    },
    meta: {},
  });

describe("Unlock sheet", () => {
  it("shows the free plan and how many chapters are open", async () => {
    server.use(http.get(`${API}/api/v1/me/access`, () => access("free", 2)));
    await renderSignedIn(<UnlockSheet visible onClose={() => undefined} />);
    expect(await screen.findByText("Unlock with a plan, coming soon")).toBeTruthy();
    expect(await screen.findByText("Free · 2 chapters open")).toBeTruthy();
  });

  it("names a paid plan the same way", async () => {
    server.use(http.get(`${API}/api/v1/me/access`, () => access("paid", 1)));
    await renderSignedIn(<UnlockSheet visible onClose={() => undefined} />);
    expect(await screen.findByText("Paid · 1 chapters open")).toBeTruthy();
  });

  it("still explains the plan when access cannot be loaded", async () => {
    server.use(http.get(`${API}/api/v1/me/access`, () => HttpResponse.error()));
    await renderSignedIn(<UnlockSheet visible onClose={() => undefined} />);
    expect(await screen.findByText("Unlock with a plan, coming soon")).toBeTruthy();
    expect(screen.queryByText(/chapters open/)).toBeNull();
  });
});
