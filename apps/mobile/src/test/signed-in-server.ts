import { http, HttpResponse } from "msw";

import { API, tokensBody } from "./api";
import { server } from "./server";

/** Real-API mode with refresh and `GET /me` answered, for screens that need a signed-in student. */
export function setupSignedInServer(): void {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_USE_MOCKS = "0";
    server.listen();
  });
  beforeEach(() =>
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
      http.get(`${API}/api/v1/me`, () =>
        HttpResponse.json({
          success: true,
          data: {
            user: tokensBody("a", "r").data.user,
            second_device_notice: false,
            missing_consents: [],
            mfa_enabled: false,
          },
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
}
