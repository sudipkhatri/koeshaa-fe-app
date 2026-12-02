import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { getAccessToken, setAccessToken } from "@/lib/session";
import { API, server } from "@/test/server";

import { signOutEverywhereRequest, signOutRequest } from "./api";

const expired = () =>
  HttpResponse.json({ error: { code: "TOKEN_INVALID", message: "expired" } }, { status: 401 });

function serveRefresh(token: string) {
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () =>
      HttpResponse.json({ success: true, data: { access_token: token, expires_in: 900 } }),
    ),
  );
}

describe("sign-out with an expired access token", () => {
  afterEach(() => setAccessToken(null));

  it("refreshes once and signs out on the server", async () => {
    setAccessToken("stale");
    serveRefresh("fresh");
    const seen: (string | null)[] = [];
    server.use(
      http.post(`${API}/api/v1/auth/sign-out`, ({ request }) => {
        const auth = request.headers.get("Authorization");
        seen.push(auth);
        return auth === "Bearer fresh" ? new HttpResponse(null, { status: 204 }) : expired();
      }),
    );

    await signOutRequest();

    expect(seen).toEqual(["Bearer stale", "Bearer fresh"]);
    expect(getAccessToken()).toBeNull();
  });

  it("confirms sign-out everywhere after a refresh", async () => {
    setAccessToken("stale");
    serveRefresh("fresh");
    server.use(
      http.post(`${API}/api/v1/auth/sign-out-everywhere`, ({ request }) =>
        request.headers.get("Authorization") === "Bearer fresh"
          ? new HttpResponse(null, { status: 204 })
          : expired(),
      ),
    );

    await expect(signOutEverywhereRequest()).resolves.toBe(true);
  });

  it("still forgets the token here when the session is already over", async () => {
    setAccessToken("stale");
    server.use(
      http.post(`${API}/api/v1/auth/sign-out`, expired),
      http.post(`${API}/api/v1/auth/refresh`, () =>
        HttpResponse.json({ error: { code: "SESSION_ENDED", message: "ended" } }, { status: 401 }),
      ),
    );

    await expect(signOutRequest()).resolves.toBeUndefined();
    expect(getAccessToken()).toBeNull();
  });

  it("does not retry a refused sign-in", async () => {
    setAccessToken("stale");
    let refreshes = 0;
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () => {
        refreshes += 1;
        return HttpResponse.json({ success: true, data: { access_token: "x", expires_in: 900 } });
      }),
      http.post(`${API}/api/v1/auth/sign-in`, () =>
        HttpResponse.json(
          { error: { code: "INVALID_CREDENTIALS", message: "no" } },
          { status: 401 },
        ),
      ),
    );
    const { api } = await import("@/lib/api");

    await expect(
      api.POST("/api/v1/auth/sign-in", {
        body: { identifier: "9800000000", password: "x", device_id: "d", device_name: "w" },
      }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(refreshes).toBe(0);
  });
});
