import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useSession, type AuthStep } from "@/features/session";
import { API, memoryTokenStore, testCore, tokensBody } from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";

import { CodeScreen } from "./CodeScreen";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
afterEach(() => {
  server.resetHandlers();
  jest.clearAllMocks();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

function Ready({ children, step }: { children: ReactNode; step: AuthStep }) {
  const session = useSession();
  const once = useRef(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    session.setFlow({
      challenge: "c".repeat(20),
      step,
      setupSecret: step === "mfa_setup" ? "SECRET-KEY-ONCE" : null,
    });
    setReady(true);
  }, [session, step]);
  return ready ? children : null;
}

describe("authenticator sign-in step", () => {
  it("sends a recovery code instead of a 6-digit authenticator code", async () => {
    let code = "";
    server.use(
      http.post(`${API}/api/v1/auth/sign-in/verify`, async ({ request }) => {
        code = ((await request.json()) as { code: string }).code;
        return HttpResponse.json({
          success: true,
          data: { tokens: tokensBody("a1", "r1").data, challenge: null },
          meta: {},
        });
      }),
    );
    await renderWithProviders(
      <Ready step="totp">
        <CodeScreen to="" toParent={false} next="signed-in" step="totp" />
      </Ready>,
      undefined,
      testCore(),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Use a recovery code" }));
    const field = screen.getByLabelText("Recovery code");
    await fireEvent.changeText(field, "short");
    expect(screen.getByRole("button", { name: "Continue" }).props.accessibilityState.disabled).toBe(
      true,
    );
    await fireEvent.changeText(field, "RECOVER-CODE-1");
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(code).toBe("RECOVER-CODE-1"));
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/home"));
  });
});
