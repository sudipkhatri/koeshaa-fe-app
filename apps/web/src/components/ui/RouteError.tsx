"use client";

import { defaultLocale, t } from "@keoshaa/i18n";

import { PageState } from "./PageState";

/** Fallback for a route segment's `error.tsx`; renders outside the locale provider. */
export function RouteError({ onRetry }: { onRetry: () => void }) {
  return (
    <PageState
      role="alert"
      title={t(defaultLocale, "state.errorTitle")}
      message={t(defaultLocale, "state.errorMessage")}
      retryLabel={t(defaultLocale, "ui.retry")}
      onRetry={onRetry}
    />
  );
}
