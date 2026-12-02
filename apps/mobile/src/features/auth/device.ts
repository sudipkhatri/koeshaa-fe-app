import * as Device from "expo-device";

const MAX_NAME = 80;

/** A label for this install, cut to what the server accepts. Never a token or an account id. */
export function deviceName(): string | null {
  const name = (Device.deviceName ?? Device.modelName ?? "").trim();
  return name === "" ? null : name.slice(0, MAX_NAME);
}
