import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import {
  API,
  currentAcademicYearHandler,
  enrollmentsHandler,
  errorBody,
  gradeLevelsHandler,
  memoryTokenStore,
  testCore,
  tokensBody,
} from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";

import { AddIdentifierScreen } from "./AddIdentifierScreen";
import { CloseAccountScreen } from "./CloseAccountScreen";
import { MeScreen } from "./MeScreen";

const EMAIL_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N2";
let mockParams: Record<string, string> = {};

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
  useLocalSearchParams: () => mockParams,
}));

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() => {
  mockParams = {};
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "refresh-2"))),
    currentAcademicYearHandler(),
    gradeLevelsHandler(),
    enrollmentsHandler(),
    http.get(`${API}/api/v1/me/devices`, () =>
      HttpResponse.json({ success: true, data: [], meta: {} }),
    ),
    http.get(`${API}/api/v1/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          user: {
            ...tokensBody("a", "r").data.user,
            identifiers: [
              {
                id: EMAIL_ID,
                kind: "email",
                value: "asha@example.com",
                verified_at: "2026-01-01T00:00:00Z",
              },
            ],
          },
          account_type: "student",
          mfa_enabled: false,
          second_device_notice: false,
          missing_consents: [],
        },
        meta: {},
      }),
    ),
  );
});
afterEach(() => {
  server.resetHandlers();
  jest.clearAllMocks();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

async function renderSignedIn(ui: React.ReactElement) {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(ui, undefined, testCore(store));
}

async function typeCode() {
  const digits = await screen.findAllByLabelText(/Digit/);
  for (let i = 0; i < 6; i += 1) {
    await fireEvent.changeText(digits[i]!, String(i + 1));
  }
}

describe("Change your name", () => {
  it("checks the name, then saves it", async () => {
    let body: unknown;
    server.use(
      http.patch(`${API}/api/v1/me`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: tokensBody("a", "r").data.user, meta: {} });
      }),
    );
    await renderSignedIn(<MeScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Change your name" }));
    const field = screen.getByLabelText("Your name");
    await fireEvent.changeText(field, "  ");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));
    expect(await screen.findByText("Please enter your name.")).toBeTruthy();

    await fireEvent.changeText(field, " Asha Shrestha ");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));
    await waitFor(() => expect(body).toEqual({ name: "Asha Shrestha" }));
    expect(await screen.findByText("Name saved")).toBeTruthy();
  });

  it("keeps the typed name when offline", async () => {
    server.use(http.patch(`${API}/api/v1/me`, () => HttpResponse.error()));
    await renderSignedIn(<MeScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Change your name" }));
    await fireEvent.changeText(screen.getByLabelText("Your name"), "Asha");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByLabelText("Your name").props.value).toBe("Asha");
  });
});

describe("Replace a sign-in method", () => {
  it("opens the replace flow from Me", async () => {
    await renderSignedIn(<MeScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Change asha@example.com" }));
    expect(routerMock.push).toHaveBeenCalledWith({
      pathname: "/me/add-identifier",
      params: { replace: EMAIL_ID },
    });
  });

  it("swaps the email for the new one", async () => {
    mockParams = { replace: EMAIL_ID };
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/me/identifiers/code`, () =>
        HttpResponse.json(
          { success: true, data: { sent_to: "n••@example.com", expires_in: 600 }, meta: {} },
          { status: 202 },
        ),
      ),
      http.post(`${API}/api/v1/me/identifiers/replace`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          success: true,
          data: {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9N4",
            kind: "email",
            value: "new@example.com",
            verified_at: "2026-01-01T00:00:00Z",
          },
          meta: {},
        });
      }),
    );
    await renderSignedIn(<AddIdentifierScreen />);
    expect(await screen.findByText("Change asha@example.com")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Phone or email"), "new@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Send code" }));
    await typeCode();
    await fireEvent.changeText(screen.getByLabelText("Current password"), "keoshaa123");
    await fireEvent.press(screen.getByRole("button", { name: "Change it" }));
    await waitFor(() => expect(routerMock.back).toHaveBeenCalled());
    expect(body).toEqual({
      replace_id: EMAIL_ID,
      identifier: "new@example.com",
      code: "123456",
      current_password: "keoshaa123",
    });
  });
});

describe("Close with a code", () => {
  it("sends a code, checks it, then closes with it", async () => {
    let closeBody: unknown;
    server.use(
      http.post(`${API}/api/v1/me/close/code`, () =>
        HttpResponse.json(
          { success: true, data: { sent_to: "a••@example.com", expires_in: 600 }, meta: {} },
          { status: 202 },
        ),
      ),
      http.post(`${API}/api/v1/me/close`, async ({ request }) => {
        closeBody = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderSignedIn(<CloseAccountScreen />);
    await fireEvent.press(screen.getByRole("radio", { name: "A code" }));
    expect(screen.getByRole("button", { name: "Close my account" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("button", { name: "Send me a code" }));
    expect(await screen.findByText("We sent a code to a••@example.com.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Close my account" }));
    expect(await screen.findByText("Enter the 6-digit code.")).toBeTruthy();

    await typeCode();
    await fireEvent.press(screen.getByRole("button", { name: "Close my account" }));
    expect(await screen.findByText("Your account is closed")).toBeTruthy();
    expect(closeBody).toEqual({ code: "123456" });
  });

  it("shows why the code was refused and keeps the account", async () => {
    server.use(
      http.post(`${API}/api/v1/me/close/code`, () =>
        HttpResponse.json(
          { success: true, data: { sent_to: "a••@example.com", expires_in: 600 }, meta: {} },
          { status: 202 },
        ),
      ),
      http.post(`${API}/api/v1/me/close`, () =>
        HttpResponse.json(errorBody("INVALID_CODE"), { status: 400 }),
      ),
    );
    await renderSignedIn(<CloseAccountScreen />);
    await fireEvent.press(screen.getByRole("radio", { name: "A code" }));
    await fireEvent.press(screen.getByRole("button", { name: "Send me a code" }));
    await typeCode();
    await fireEvent.press(screen.getByRole("button", { name: "Close my account" }));
    expect(await screen.findByText(/That code is not right/)).toBeTruthy();
    expect(screen.queryByText("Your account is closed")).toBeNull();
  });
});
