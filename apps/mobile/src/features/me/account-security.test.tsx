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
import { BackupCodesScreen } from "./BackupCodesScreen";
import { MeScreen } from "./MeScreen";
import { SecurityScreen } from "./SecurityScreen";

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
  useLocalSearchParams: () => ({}),
}));

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() =>
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "refresh-2"))),
    currentAcademicYearHandler(),
    gradeLevelsHandler(),
    enrollmentsHandler(),
  ),
);
afterEach(() => {
  server.resetHandlers();
  jest.clearAllMocks();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

const PHONE_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";
const EMAIL_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N2";

function mePayload(options?: {
  identifiers?: { id: string; kind: string; value: string; verified_at: string | null }[];
  mfa?: boolean;
}) {
  const identifiers = options?.identifiers ?? [
    {
      id: PHONE_ID,
      kind: "phone",
      value: "+9779800000002",
      verified_at: "2026-01-01T00:00:00Z",
    },
    {
      id: EMAIL_ID,
      kind: "email",
      value: "asha@example.com",
      verified_at: "2026-01-01T00:00:00Z",
    },
  ];
  return {
    success: true,
    data: {
      user: { ...tokensBody("a", "r").data.user, identifiers },
      account_type: "student",
      mfa_enabled: options?.mfa ?? false,
      second_device_notice: false,
      missing_consents: [],
    },
    meta: {},
  };
}

async function renderSignedIn(ui: React.ReactElement) {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(ui, undefined, testCore(store));
}

describe("Account identifiers", () => {
  it("lists sign-in methods and blocks removing the last one", async () => {
    server.use(
      http.get(`${API}/api/v1/me`, () =>
        HttpResponse.json(
          mePayload({
            identifiers: [
              {
                id: PHONE_ID,
                kind: "phone",
                value: "+9779800000002",
                verified_at: "2026-01-01T00:00:00Z",
              },
            ],
          }),
        ),
      ),
      http.get(`${API}/api/v1/me/devices`, () =>
        HttpResponse.json({ success: true, data: [], meta: {} }),
      ),
    );
    await renderSignedIn(<MeScreen />);
    expect(await screen.findByText("How you sign in")).toBeTruthy();
    expect(screen.getByText("+977 9800000002")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Keep this one" })).toBeDisabled();
  });

  it("removes a method after password confirmation", async () => {
    let deleted = "";
    let body: Record<string, unknown> = {};
    server.use(
      http.get(`${API}/api/v1/me`, () => HttpResponse.json(mePayload())),
      http.get(`${API}/api/v1/me/devices`, () =>
        HttpResponse.json({ success: true, data: [], meta: {} }),
      ),
      http.delete(`${API}/api/v1/me/identifiers/${EMAIL_ID}`, async ({ request }) => {
        deleted = EMAIL_ID;
        body = (await request.json()) as Record<string, unknown>;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderSignedIn(<MeScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Remove asha@example.com" }));
    const password = await screen.findByLabelText("Current password");
    await fireEvent.changeText(password, "keoshaa123");
    await fireEvent.press(screen.getByRole("button", { name: "Remove it" }));
    await waitFor(() => expect(deleted).toBe(EMAIL_ID));
    expect(body).toEqual({ current_password: "keoshaa123" });
    expect(await screen.findByText("Sign-in method removed")).toBeTruthy();
  });

  it("adds a phone after code and password", async () => {
    let codeBody: Record<string, unknown> = {};
    let addBody: Record<string, unknown> = {};
    server.use(
      http.post(`${API}/api/v1/me/identifiers/code`, async ({ request }) => {
        codeBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          { success: true, data: { sent_to: "+97798••••78", expires_in: 600 }, meta: {} },
          { status: 202 },
        );
      }),
      http.post(`${API}/api/v1/me/identifiers`, async ({ request }) => {
        addBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            success: true,
            data: {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9N3",
              kind: "phone",
              value: "+9779812345678",
              verified_at: "2026-01-01T00:00:00Z",
            },
            meta: {},
          },
          { status: 201 },
        );
      }),
    );
    await renderSignedIn(<AddIdentifierScreen />);
    await fireEvent.changeText(screen.getByLabelText("Phone or email"), "9812345678");
    await fireEvent.press(screen.getByRole("button", { name: "Send code" }));
    expect(await screen.findByText(/We sent a code/)).toBeTruthy();
    expect(codeBody).toEqual({ identifier: "+9779812345678" });

    const digits = screen.getAllByLabelText(/Digit/);
    for (let i = 0; i < 6; i += 1) {
      await fireEvent.changeText(digits[i]!, String(i + 1));
    }
    await fireEvent.changeText(screen.getByLabelText("Current password"), "keoshaa123");
    await fireEvent.press(screen.getByRole("button", { name: "Add this way" }));
    await waitFor(() => expect(routerMock.back).toHaveBeenCalled());
    expect(addBody).toEqual({
      identifier: "+9779812345678",
      code: "123456",
      current_password: "keoshaa123",
    });
  });

  it("keeps values on a failed add and shows the refusal", async () => {
    server.use(
      http.post(`${API}/api/v1/me/identifiers/code`, () =>
        HttpResponse.json(
          { success: true, data: { sent_to: "a@example.com", expires_in: 600 }, meta: {} },
          { status: 202 },
        ),
      ),
      http.post(`${API}/api/v1/me/identifiers`, () =>
        HttpResponse.json(errorBody("IDENTIFIER_TAKEN"), { status: 409 }),
      ),
    );
    await renderSignedIn(<AddIdentifierScreen />);
    await fireEvent.changeText(screen.getByLabelText("Phone or email"), "a@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Send code" }));
    const digits = await screen.findAllByLabelText(/Digit/);
    for (let i = 0; i < 6; i += 1) {
      await fireEvent.changeText(digits[i]!, "1");
    }
    await fireEvent.changeText(screen.getByLabelText("Current password"), "keoshaa123");
    await fireEvent.press(screen.getByRole("button", { name: "Add this way" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByLabelText("Current password").props.value).toBe("keoshaa123");
    expect(screen.getByText(/We sent a code to a@example.com/)).toBeTruthy();
    expect(routerMock.back).not.toHaveBeenCalled();
  });
});

describe("Security hub", () => {
  it("opens password and devices from Me and notes missing student backup codes", async () => {
    server.use(
      http.get(`${API}/api/v1/me`, () => HttpResponse.json(mePayload({ mfa: false }))),
      http.get(`${API}/api/v1/me/devices`, () =>
        HttpResponse.json({ success: true, data: [], meta: {} }),
      ),
    );
    await renderSignedIn(<MeScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: /Password and devices/ }));
    expect(routerMock.push).toHaveBeenCalledWith("/me/security");

    await renderSignedIn(<SecurityScreen />);
    expect(await screen.findByText(/API to be added for student SMS backup/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Make new codes" })).toBeNull();
  });

  it("mints recovery codes when MFA is on", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${API}/api/v1/me/mfa/recovery-codes`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          data: ["AAAA-1111", "BBBB-2222"],
          meta: {},
        });
      }),
    );
    await renderSignedIn(<BackupCodesScreen />);
    await fireEvent.changeText(screen.getByLabelText("Authenticator code"), "123456");
    await fireEvent.press(screen.getByRole("button", { name: "Make new codes" }));
    expect(await screen.findByText("AAAA-1111")).toBeTruthy();
    expect(screen.getByText("BBBB-2222")).toBeTruthy();
    expect(body).toEqual({ code: "123456" });
  });

  it("shows Make new codes on Security when MFA is enabled", async () => {
    server.use(
      http.get(`${API}/api/v1/me`, () => HttpResponse.json(mePayload({ mfa: true }))),
      http.get(`${API}/api/v1/me/devices`, () =>
        HttpResponse.json({ success: true, data: [], meta: {} }),
      ),
    );
    await renderSignedIn(<SecurityScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Make new codes" }));
    expect(routerMock.push).toHaveBeenCalledWith("/me/backup-codes");
  });
});
