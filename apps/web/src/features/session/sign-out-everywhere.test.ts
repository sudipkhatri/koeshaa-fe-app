import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { getAccessToken, setAccessToken } from "@/lib/session";
import { API, server } from "@/test/server";

import { signOutEverywhereRequest } from "./api";

describe("signOutEverywhereRequest", () => {
  afterEach(() => setAccessToken(null));

  it("clears the access token when every device is signed out", async () => {
    setAccessToken("access-1");
    server.use(
      http.post(
        `${API}/api/v1/auth/sign-out-everywhere`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await expect(signOutEverywhereRequest()).resolves.toBe(true);
    expect(getAccessToken()).toBeNull();
  });

  it("still clears the access token when the call fails", async () => {
    setAccessToken("access-1");
    server.use(http.post(`${API}/api/v1/auth/sign-out-everywhere`, () => HttpResponse.error()));
    await expect(signOutEverywhereRequest()).resolves.toBe(false);
    expect(getAccessToken()).toBeNull();
  });
});
