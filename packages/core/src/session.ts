/**
 * How each app keeps a signing-in session (backend ADR 0013). Implementations live in the apps:
 * mobile keeps the refresh token in secure storage; the web keeps it in an `HttpOnly` cookie and
 * never sees it. The access token lives in memory only.
 */

export interface Tokens {
  readonly accessToken: string;
  /** Mobile only; the web gets a cookie instead. */
  readonly refreshToken?: string | null;
  readonly expiresInSeconds: number;
}

export interface TokenStore {
  getAccessToken(): string | null;
  setTokens(tokens: Tokens): Promise<void>;
  /** Mobile: from secure storage. Web: null (the browser sends the cookie). */
  getRefreshToken(): Promise<string | null>;
  clear(): Promise<void>;
}

/** Auth routes that need a live access token, so an expired one is refreshed and retried. */
const SIGNED_IN_AUTH_PATHS: ReadonlySet<string> = new Set([
  "/api/v1/auth/sign-out",
  "/api/v1/auth/sign-out-everywhere",
]);

/**
 * Whether a `401` on this path may be answered by refreshing once and retrying. Public auth routes
 * (sign-in, codes, register, refresh, reset) answer `401` for wrong input, not an expired token.
 */
export function canRetryAfterRefresh(pathname: string): boolean {
  return !pathname.startsWith("/api/v1/auth/") || SIGNED_IN_AUTH_PATHS.has(pathname);
}

/** A random id created once per install (mobile) or browser profile (web); never personal data. */
export interface DeviceIdentity {
  getDeviceId(): Promise<string>;
}
