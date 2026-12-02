import { ApiError, NetworkError } from "@keoshaa/core";
import { isErrorCode, type MessageKey } from "@keoshaa/i18n";

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

const withReference = (message: string, requestId: string | undefined) =>
  requestId ? `${message}\nRef: ${requestId}` : message;

/** The one place that turns a failure into a friendly message; pure, never shows the server's text. */
export function errorMessage(
  error: unknown,
  t: Translate,
  formatClock: (seconds: number) => string,
): string {
  if (error instanceof NetworkError) return t("errors.network");
  if (error instanceof ApiError) {
    if (isErrorCode(error.code)) {
      return t(`errors.${error.code}` as MessageKey, {
        time: formatClock(error.retryAfterSeconds ?? 60),
      });
    }
    if (error.status === 429) {
      return t("errors.TOO_MANY_REQUESTS", { time: formatClock(error.retryAfterSeconds ?? 60) });
    }
    if (error.status >= 500) {
      return withReference(t("errors.HTTP_500"), error.requestId);
    }
    return withReference(t("errors.unknown"), error.requestId);
  }
  return t("errors.unknown");
}

/** Server faults and unknown failures are worth a report; connection, 4xx and rate limits are not. */
export function shouldReport(error: unknown): boolean {
  if (error instanceof NetworkError) return false;
  if (error instanceof ApiError) return error.status >= 500;
  return true;
}

export const isNetworkError = (error: unknown): boolean => error instanceof NetworkError;

/** Rate-limit answers carry the time to wait; screens disable the action until then. */
export function retryAfterSeconds(error: unknown): number {
  return error instanceof ApiError && error.status === 429 ? (error.retryAfterSeconds ?? 60) : 0;
}

/** Whether a failed query should be tried again: connection problems and 5xx only (data-fetching.md). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof NetworkError) return true;
  return error instanceof ApiError && error.status >= 500;
}
