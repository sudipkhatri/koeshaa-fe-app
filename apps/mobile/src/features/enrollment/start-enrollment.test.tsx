import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { PickClassScreen } from "@/features/onboarding/PickClassScreen";
import {
  API,
  currentAcademicYearHandler,
  enrollmentFixture,
  enrollmentsHandler,
  memoryTokenStore,
  testCore,
  tokensBody,
} from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";

import { EnrolmentScreen } from "./EnrolmentScreen";

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
  useLocalSearchParams: () => ({}),
}));

const pool = (grade: string, optionalRequired: number) => ({
  pool_version_id: `pv-${grade}`,
  grade_level_id: grade,
  stream_id: null,
  optional_required: optionalRequired,
  compulsory: [
    {
      subject_id: "c1",
      code: "sci",
      name: "Science",
      availability: "available",
      expected_on: null,
    },
  ],
  optional:
    optionalRequired > 0
      ? [
          {
            subject_id: "o1",
            code: "art",
            name: "Art",
            availability: "available",
            expected_on: null,
          },
        ]
      : [],
});

let corrections: unknown[] = [];
let writes: string[] = [];

function serve(current: Record<string, unknown>, poolFor8 = pool("g8", 0)) {
  server.use(
    enrollmentsHandler([current]),
    http.get(`${API}/api/v1/catalog/grade-levels`, () =>
      HttpResponse.json({
        success: true,
        data: [
          { id: "g7", code: "c7", name: "Class 7", stream_required: false },
          { id: "g8", code: "c8", name: "Class 8", stream_required: false },
        ],
        meta: {},
      }),
    ),
    http.get(`${API}/api/v1/catalog/grade-levels/c8/pool`, () =>
      HttpResponse.json({ success: true, data: poolFor8, meta: {} }),
    ),
    http.post(`${API}/api/v1/me/enrollments/e1/corrections`, async ({ request }) => {
      corrections.push(await request.json());
      return HttpResponse.json({ success: true, data: current, meta: {} });
    }),
    http.patch(`${API}/api/v1/me/enrollments/e1`, () => {
      writes.push("patch");
      return HttpResponse.json({ success: true, data: current, meta: {} });
    }),
    http.post(`${API}/api/v1/me/enrollments`, () => {
      writes.push("create");
      return HttpResponse.json({ success: true, data: current, meta: {} });
    }),
  );
}

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() => {
  corrections = [];
  writes = [];
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
    currentAcademicYearHandler(),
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

async function pickClass8() {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  await renderWithProviders(<PickClassScreen />, undefined, testCore(store));
  await fireEvent.press(await screen.findByRole("button", { name: "Class 8" }));
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
}

describe("picking a class", () => {
  it("keeps a draft's class instead of patching the old one", async () => {
    serve(enrollmentFixture({ state: "draft", draft_step: 2 }));
    await pickClass8();
    expect(await screen.findByText(/You already started with a different class/)).toBeTruthy();
    expect(writes).toEqual([]);
  });

  it("does not try a correction once the window has closed", async () => {
    serve(enrollmentFixture({ window_open: false }));
    await pickClass8();
    expect(await screen.findByText("The time to change your class has passed.")).toBeTruthy();
    expect(corrections).toEqual([]);
  });

  it("corrects a confirmed class in its window, then goes home", async () => {
    serve(enrollmentFixture());
    await pickClass8();
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/home"));
    expect(corrections).toEqual([{ grade_level_id: "g8", stream_id: null }]);
  });

  it("asks for optionals first when the new class needs them", async () => {
    serve(enrollmentFixture(), pool("g8", 1));
    await pickClass8();
    await waitFor(() =>
      expect(routerMock.push).toHaveBeenCalledWith({
        pathname: "/onboarding/pick-optionals",
        params: { enrollmentId: "e1", grade: "8", stream: "", mode: "correct" },
      }),
    );
    expect(corrections).toEqual([]);
  });
});

describe("class info", () => {
  it("still shows the class when the current year cannot be read", async () => {
    serve(enrollmentFixture());
    server.use(
      http.get(`${API}/api/v1/catalog/academic-years/current`, () =>
        HttpResponse.json(
          { success: false, error: { code: "ACADEMIC_YEAR_NOT_FOUND", message: "none" } },
          { status: 404 },
        ),
      ),
    );
    const store = memoryTokenStore("refresh-1");
    await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
    await renderWithProviders(<EnrolmentScreen />, undefined, testCore(store));
    expect(await screen.findByText("Mathematics")).toBeTruthy();
  });
});
