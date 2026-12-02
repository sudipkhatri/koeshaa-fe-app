import { focusManager } from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

/**
 * Tells TanStack Query when the app comes back to the foreground. Queries opt in with
 * `refetchOnWindowFocus: true`; the default stays off to save data.
 */
export function startFocusWatch(): () => void {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener("change", (status: AppStateStatus) =>
      setFocused(status === "active"),
    );
    return () => subscription.remove();
  });
  return () => focusManager.setEventListener(() => undefined);
}
