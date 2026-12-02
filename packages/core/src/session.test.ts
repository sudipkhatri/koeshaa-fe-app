import { describe, expect, it } from "vitest";

import { canRetryAfterRefresh } from "./session";

describe("canRetryAfterRefresh", () => {
  it("retries signed-in routes, including sign-out", () => {
    expect(canRetryAfterRefresh("/api/v1/me")).toBe(true);
    expect(canRetryAfterRefresh("/api/v1/auth/sign-out")).toBe(true);
    expect(canRetryAfterRefresh("/api/v1/auth/sign-out-everywhere")).toBe(true);
  });

  it("never retries public auth routes", () => {
    for (const path of [
      "/api/v1/auth/sign-in",
      "/api/v1/auth/sign-in/verify",
      "/api/v1/auth/codes",
      "/api/v1/auth/register/student",
      "/api/v1/auth/refresh",
      "/api/v1/auth/password/reset",
    ]) {
      expect(canRetryAfterRefresh(path)).toBe(false);
    }
  });
});
