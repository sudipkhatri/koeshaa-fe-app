import type { SignInMethod } from "./api";

/** Nepali mobile numbers as `+977 98…`; everything else as stored. */
export function displayValue(item: SignInMethod): string {
  if (item.kind !== "phone") return item.value;
  const digits = item.value.replace(/\D/g, "").replace(/^977/, "");
  return digits.length === 10 ? `+977 ${digits}` : item.value;
}
