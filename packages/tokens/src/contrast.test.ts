// @vitest-environment node
import { describe, expect, it } from "vitest";

import { color } from "./index.ts";
import type { ColorScheme, Palette } from "./index.ts";

type Flat = { [K in keyof Palette as Palette[K] extends string ? K : never]: string };
type Admin = keyof Palette["admin"];

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
};
const ratio = (a: string, b: string) => {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** [text, fill]: every pair needs 4.5:1 (body text). */
const pairs: [keyof Flat, keyof Flat][] = [
  ["text", "background"],
  ["text", "surface"],
  ["text", "surfaceMuted"],
  ["textMuted", "background"],
  ["textMuted", "surface"],
  ["onPrimary", "primary"],
  ["onPrimary", "primaryPressed"],
  ["onPrimaryTint", "primaryTint"],
  ["footerText", "footer"],
  ["onRewardTint", "rewardTint"],
  ["onSuccessTint", "successTint"],
  ["onDangerTint", "dangerTint"],
  ["onDangerFill", "dangerFill"],
];

const adminPairs: [Admin, Admin][] = [
  ["ink", "page"],
  ["ink", "surface"],
  ["soft", "surface"],
  ["soft", "page"],
  ["quiet", "surface"],
  ["onTint", "surface"],
  ["danger", "surface"],
];

describe.each(["light", "dark"] as ColorScheme[])("contrast (%s)", (scheme) => {
  const palette = color[scheme];
  it.each(pairs)("%s on %s is at least 4.5:1", (fg, bg) => {
    expect(ratio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(adminPairs)("admin %s on %s is at least 4.5:1", (fg, bg) => {
    expect(ratio(palette.admin[fg], palette.admin[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
