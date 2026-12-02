import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API, memoryTokenStore, testCore, tokensBody } from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { ReportProblemSheet } from "./ReportProblemSheet";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() =>
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "refresh-2"))),
  ),
);
afterEach(() => server.resetHandlers());
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

async function renderSheet(targetType: "screen" | "question", onClose = jest.fn()) {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(
    <ReportProblemSheet
      visible
      onClose={onClose}
      targetType={targetType}
      targetId="learn.chapter:c1"
    />,
    undefined,
    testCore(store),
  );
  return onClose;
}

describe("Report a problem", () => {
  it("asks for a reason, then sends it with the note", async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/me/feedback`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            success: true,
            data: {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9N8",
              status: "open",
              created_at: "2026-12-02T00:00:00Z",
            },
            meta: {},
          },
          { status: 201 },
        );
      }),
    );
    const onClose = await renderSheet("screen");
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText("Pick what kind of problem it is.")).toBeTruthy();
    expect(body).toBeUndefined();

    await fireEvent.press(screen.getByRole("radio", { name: "There is a spelling mistake" }));
    await fireEvent.changeText(screen.getByLabelText("Anything to add (optional)"), "  Topic 2  ");
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(body).toEqual({
        target_type: "screen",
        target_id: "learn.chapter:c1",
        reason: "typo",
        message: "Topic 2",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("offers 'wrong answer' only for questions", async () => {
    await renderSheet("screen");
    expect(screen.queryByRole("radio", { name: "The answer is wrong" })).toBeNull();
    await renderSheet("question");
    expect(screen.getByRole("radio", { name: "The answer is wrong" })).toBeTruthy();
  });

  it("keeps the note when offline", async () => {
    server.use(http.post(`${API}/api/v1/me/feedback`, () => HttpResponse.error()));
    const onClose = await renderSheet("screen");
    await fireEvent.press(screen.getByRole("radio", { name: "Something is broken" }));
    await fireEvent.changeText(screen.getByLabelText("Anything to add (optional)"), "Video stops");
    await fireEvent.press(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByLabelText("Anything to add (optional)").props.value).toBe("Video stops");
    expect(onClose).not.toHaveBeenCalled();
  });
});
