import type { Locale } from "@keoshaa/i18n";

const UNITS = ["kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

/** 0 KB, 860 KB, 2.4 MB, 1.4 GB — powers of 1024, in the page language's digits. */
export function formatBytes(bytes: number, locale: Locale): string {
  let value = Math.max(0, bytes) / 1024;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return new Intl.NumberFormat(locale === "ne" ? "ne-NP" : "en-GB", {
    style: "unit",
    unit: UNITS[unit],
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(value);
}
