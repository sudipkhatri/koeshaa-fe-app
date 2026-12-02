import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { startFocusWatch } from "./app-focus";
import { startConnectivityWatch } from "./connectivity";
import { LocaleProvider } from "./locale";
import type { Preferences } from "./preferences";
import { createQueryClient } from "./query";
import { ThemeProvider } from "./theme";
import { ToastProvider } from "./toast";

interface AppProvidersProps {
  initial: Preferences;
  children: ReactNode;
  /** Tests turn retries off so failures show at once. */
  retryQueries?: boolean;
  /** Tests pass `Infinity` so cache clean-up timers do not keep Jest running after the suite. */
  queryGcTime?: number;
}

/** Everything screens read from context except the session (see `SessionRoot`): server cache, theme, language, toasts. */
export function AppProviders({
  initial,
  children,
  retryQueries = true,
  queryGcTime,
}: AppProvidersProps) {
  const [queryClient] = useState(() =>
    createQueryClient(
      queryGcTime === undefined
        ? { retry: retryQueries }
        : { retry: retryQueries, gcTime: queryGcTime },
    ),
  );
  useEffect(() => startConnectivityWatch(), []);
  useEffect(() => startFocusWatch(), []);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider initial={initial.theme}>
        <LocaleProvider initial={initial.locale}>
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
