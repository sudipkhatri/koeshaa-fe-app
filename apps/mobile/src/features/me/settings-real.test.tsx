import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API, errorBody, memoryTokenStore, testCore, tokensBody } from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { SettingsScreen } from "./SettingsScreen";
import type { KindPreferences } from "./settings-api";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

const PREFS: KindPreferences[] = [
  {
    kind: "guardian_request",
    description: "Someone asks to be your parent",
    mandatory: true,
    channels: [{ channel: "in_app", mode: "instant", allowed_modes: ["instant"] }],
  },
  {
    kind: "study_reminder",
    description: "Time to study",
    mandatory: false,
    channels: [
      { channel: "in_app", mode: "daily", allowed_modes: ["instant", "daily", "off"] },
      { channel: "webhook", mode: "off", allowed_modes: ["instant", "off"] },
    ],
  },
];

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() =>
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "refresh-2"))),
    http.get(`${API}/api/v1/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          user: tokensBody("a", "r").data.user,
          account_type: "student",
          mfa_enabled: false,
          second_device_notice: false,
          missing_consents: [],
          data_saver: false,
        },
        meta: {},
      }),
    ),
    http.get(`${API}/api/v1/notifications/preferences`, () =>
      HttpResponse.json({ success: true, data: PREFS, meta: {} }),
    ),
  ),
);
afterEach(() => server.resetHandlers());
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

async function renderSettings() {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(<SettingsScreen />, undefined, testCore(store));
}

describe("Language and data", () => {
  it("saves the language on the account", async () => {
    let body: unknown;
    server.use(
      http.patch(`${API}/api/v1/me`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: tokensBody("a", "r").data.user, meta: {} });
      }),
    );
    await renderSettings();
    await fireEvent.press(screen.getByRole("radio", { name: "नेपाली" }));
    await waitFor(() => expect(body).toEqual({ locale: "ne" }));
  });

  it("turns data saver on", async () => {
    let body: unknown;
    server.use(
      http.put(`${API}/api/v1/me/study-preferences`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          success: true,
          data: { locale: "en", data_saver: true, countdown_on: false },
          meta: {},
        });
      }),
    );
    await renderSettings();
    await fireEvent.press(await screen.findByRole("switch", { name: "Data saver" }));
    await waitFor(() => expect(body).toEqual({ data_saver: true }));
    expect(
      screen.getByRole("switch", { name: "Data saver" }).props.accessibilityState.checked,
    ).toBe(true);
  });

  it("puts data saver back when saving fails", async () => {
    server.use(http.put(`${API}/api/v1/me/study-preferences`, () => HttpResponse.error()));
    await renderSettings();
    await fireEvent.press(await screen.findByRole("switch", { name: "Data saver" }));
    expect(await screen.findByText(/Data saver did not change/)).toBeTruthy();
    expect(
      screen.getByRole("switch", { name: "Data saver" }).props.accessibilityState.checked,
    ).toBe(false);
  });

  it("draws the server's kinds, locks required ones and hides webhooks", async () => {
    await renderSettings();
    expect(await screen.findByText("Someone asks to be your parent")).toBeTruthy();
    expect(screen.getByText("Always on — this one cannot be turned off")).toBeTruthy();
    expect(screen.queryByText("Webhook")).toBeNull();
    expect(screen.getByRole("radio", { name: "Once a day" }).props.accessibilityState.checked).toBe(
      true,
    );
  });

  it("saves a choice on tap and undoes it when refused", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.put(`${API}/api/v1/notifications/preferences`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(errorBody("VALIDATION_ERROR"), { status: 422 });
      }),
    );
    await renderSettings();
    await fireEvent.press(await screen.findByRole("radio", { name: "Off" }));
    await waitFor(() =>
      expect(bodies).toEqual([
        { changes: [{ kind: "study_reminder", channel: "in_app", mode: "off" }] },
      ]),
    );
    expect(await screen.findByText(/That change was not saved/)).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Once a day" }).props.accessibilityState.checked).toBe(
      true,
    );
  });
});
