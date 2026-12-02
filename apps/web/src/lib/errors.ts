import { ApiError, NetworkError } from "@keoshaa/core";
import { isErrorCode, type Locale, type MessageKey } from "@keoshaa/i18n";

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

/** Turns a failure into a catalogue message. The server's own text is never shown. */
export function errorMessage(
  error: unknown,
  translate: Translate,
  formatClock: (seconds: number) => string,
): string {
  if (error instanceof NetworkError) return translate("errors.network");
  if (error instanceof ApiError) {
    const time = formatClock(error.retryAfterSeconds ?? 60);
    if (isErrorCode(error.code)) return translate(`errors.${error.code}` as MessageKey, { time });
    if (error.status === 429) return translate("errors.TOO_MANY_REQUESTS", { time });
    if (error.status >= 500) return translate("errors.HTTP_500");
    return translate("errors.unknown");
  }
  return translate("errors.unknown");
}

/** Connection problems and 5xx only, and only twice (data-fetching.md). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof NetworkError) return true;
  return error instanceof ApiError && error.status >= 500;
}

/** When the visitor can try again, as a Kathmandu clock time. */
export function formatRetryTime(seconds: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ne" ? "ne-NP" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(Date.now() + seconds * 1000));
}
