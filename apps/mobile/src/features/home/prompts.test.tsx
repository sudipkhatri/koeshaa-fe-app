import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import {
  API,
  currentAcademicYearHandler,
  enrollmentsHandler,
  enrollmentFixture,
  errorBody,
  gradeLevelsHandler,
  memoryTokenStore,
  testCore,
  tokensBody,
} from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";

import { HomeScreen } from "./HomeScreen";

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
}));

const YEAR = "01J9Z8Y7X6W5V4T3S2R1Q0P9N8";

type PromptRow = {
  prompt: string;
  academic_year_id: string;
  academic_year_label: string;
};

const profile = (overrides: { account_type?: string; second_device_notice?: boolean } = {}) =>
  http.get(`${API}/api/v1/me`, () =>
    HttpResponse.json({
      success: true,
      data: {
        user: tokensBody("a", "r").data.user,
        account_type: overrides.account_type ?? "student",
        mfa_enabled: false,
        second_device_notice: overrides.second_device_notice ?? false,
        missing_consents: [],
      },
      meta: {},
    }),
  );

const homeExtras = () => [
  http.get(`${API}/api/v1/me/daily-sets/today`, () =>
    HttpResponse.json({ success: true, data: null, meta: {} }),
  ),
  http.get(`${API}/api/v1/me/practice/candidates`, () =>
    HttpResponse.json({ success: true, data: [], meta: {} }),
  ),
];

/** Mutable open list so invalidate after dismiss matches the server. */
function openPrompts(initial: PromptRow[]) {
  let open = [...initial];
  return {
    get: () =>
      http.get(`${API}/api/v1/me/prompts`, () =>
        HttpResponse.json({ success: true, data: open, meta: {} }),
      ),
    dismissPut: (kind: string) =>
      http.put(`${API}/api/v1/me/prompts/${kind}/dismiss`, () => {
        open = open.filter((row) => row.prompt !== kind);
        return new HttpResponse(null, { status: 204 });
      }),
    clear: (kind: string) => {
      open = open.filter((row) => row.prompt !== kind);
    },
  };
}

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() =>
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
    profile(),
    http.get(`${API}/api/v1/me/prompts`, () =>
      HttpResponse.json({ success: true, data: [], meta: {} }),
    ),
    ...homeExtras(),
    currentAcademicYearHandler(),
    gradeLevelsHandler(),
    enrollmentsHandler([enrollmentFixture()]),
    http.get(`${API}/api/v1/catalog/grade-levels/:grade/free-slice`, () =>
      HttpResponse.json({
        success: true,
        data: { grade_level_id: "g7", stream_id: null, subjects: [] },
        meta: {},
      }),
    ),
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

async function renderHome() {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(<HomeScreen />, undefined, testCore(store));
}

describe("Home prompts", () => {
  it("shows the first open prompt from the server", async () => {
    const prompts = openPrompts([
      {
        prompt: "optionals",
        academic_year_id: YEAR,
        academic_year_label: "2083",
      },
    ]);
    server.use(prompts.get());
    await renderHome();
    expect(await screen.findByText("Pick your two optionals")).toBeTruthy();
    expect(screen.getByText(/Dismissing this keeps it away/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Choose them now" }));
    expect(routerMock.push).toHaveBeenCalledWith("/me/enrolment");
  });

  it("dismisses second_device with PUT and removes the nudge", async () => {
    const prompts = openPrompts([
      {
        prompt: "second_device",
        academic_year_id: YEAR,
        academic_year_label: "2083",
      },
    ]);
    server.use(prompts.get(), prompts.dismissPut("second_device"));
    await renderHome();
    expect(await screen.findByText("Signed in on more than one device")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByText("Signed in on more than one device")).toBeNull());
  });

  it("shows the second-device notice from GET /me, which the prompt list never includes", async () => {
    let dismissed = 0;
    server.use(
      profile({ second_device_notice: true }),
      http.put(`${API}/api/v1/me/prompts/second_device/dismiss`, () => {
        dismissed += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderHome();
    expect(await screen.findByText("Signed in on more than one device")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByText("Signed in on more than one device")).toBeNull());
    expect(dismissed).toBe(1);
  });

  it("does not ask for prompts for a staff account, which the server refuses", async () => {
    let asked = 0;
    server.use(
      profile({ account_type: "staff" }),
      http.get(`${API}/api/v1/me/prompts`, () => {
        asked += 1;
        return HttpResponse.json(errorBody("FORBIDDEN"), { status: 403 });
      }),
    );
    await renderHome();
    expect(await screen.findByText("Namaste, Aarav")).toBeTruthy();
    expect(asked).toBe(0);
  });

  it("dismisses new_year with later via the dedicated POST", async () => {
    let body: Record<string, unknown> = {};
    const prompts = openPrompts([
      {
        prompt: "new_year",
        academic_year_id: YEAR,
        academic_year_label: "2083",
      },
    ]);
    server.use(
      prompts.get(),
      http.post(`${API}/api/v1/me/prompts/new-year/dismiss`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        prompts.clear("new_year");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderHome();
    expect(await screen.findByText(/A new school year/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(body).toEqual({ academic_year_id: YEAR, reason: "later" }));
  });

  it("keeps Home usable when prompts fail", async () => {
    server.use(
      http.get(`${API}/api/v1/me/prompts`, () =>
        HttpResponse.json(errorBody("INTERNAL_ERROR"), { status: 500 }),
      ),
    );
    await renderHome();
    expect(await screen.findByText("Namaste, Aarav")).toBeTruthy();
    expect(screen.queryByText("Pick your two optionals")).toBeNull();
  });

  it("does not double-submit dismiss", async () => {
    let calls = 0;
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const prompts = openPrompts([
      {
        prompt: "reminder",
        academic_year_id: YEAR,
        academic_year_label: "2083",
      },
    ]);
    server.use(
      prompts.get(),
      http.put(`${API}/api/v1/me/prompts/reminder/dismiss`, async () => {
        calls += 1;
        await gate;
        prompts.clear("reminder");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderHome();
    await fireEvent.press(await screen.findByRole("button", { name: "Not yet" }));
    await fireEvent.press(screen.getByRole("button", { name: "Not yet" }));
    expect(calls).toBe(1);
    release();
    await waitFor(() => expect(screen.queryByText("Time to study")).toBeNull());
  });
});
