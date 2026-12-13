import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { SessionRoot } from "@/features/session";
import type { SessionCore } from "@/features/session/core";

import { AppProviders } from "@/lib/providers";
import { defaultPreferences } from "@/lib/preferences";
import type { Preferences } from "@/lib/preferences";

import { memoryTokenStore, testCore } from "./api";

/** Renders inside the same providers the app uses; pass preferences to start in Nepali or dark. */
export function renderWithProviders(
  ui: ReactElement,
  preferences?: Partial<Preferences>,
  core?: SessionCore | null,
) {
  return render(
    <AppProviders
      initial={{ ...defaultPreferences, ...preferences }}
      retryQueries={false}
      queryGcTime={Infinity}
    >
      <SessionRoot {...(core !== undefined ? { core } : {})}>{ui}</SessionRoot>
    </AppProviders>,
  );
}

/** Renders with a signed-in session whose requests go to the MSW server. */
export async function renderSignedIn(ui: ReactElement, preferences?: Partial<Preferences>) {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  return renderWithProviders(ui, preferences, testCore(store));
}
