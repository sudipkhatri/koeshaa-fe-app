/**
 * Design tokens shared by the web and mobile apps (Keosha Study brand, guidelines v2): Paper and
 * white with neutral greys, Forest green for main actions only. One source for colours,
 * spacing, radii, type and shadows. `scripts/generate.ts` turns them into the web `@theme` and the
 * NativeWind theme; `src/theme.test.ts` fails when a generated file drifts.
 */

const light = {
  background: "#FBFAF8",
  surface: "#FFFFFF",
  surfaceMuted: "#F2F2EF",
  /** White page behind the public web, from the design boards. */
  canvas: "#FFFFFF",
  /** Quiet section fill on the public web. */
  mist: "#F7F7F4",
  /** Hairline on white, from the design boards. */
  line: "#E7E7E3",
  text: "#1A1D1B",
  textMuted: "#5C625E",
  /** Body copy on the public pages. */
  inkSoft: "#474C49",
  border: "#E2E2DE",
  /** Footer field from the landing board. */
  footer: "#1A1D1B",
  footerText: "#B4B8B5",
  primary: "#11532D",
  primaryPressed: "#0B3C20",
  onPrimary: "#FBFAF8",
  primaryTint: "#E9F4EC",
  onPrimaryTint: "#11532D",
  /** Forest green band; Paper text on it clears 8:1. */
  hero: "#11532D",
  reward: "#E9AB34",
  onReward: "#3A2A04",
  rewardTint: "#F8E7C0",
  onRewardTint: "#3A2A04",
  success: "#10B981",
  successTint: "#D9F6EA",
  onSuccessTint: "#065F46",
  danger: "#F43F5E",
  dangerTint: "#FFE4E8",
  onDangerTint: "#9F1239",
  dangerFill: "#E11D48",
  onDangerFill: "#FFFFFF",
  skyTint: "#E0F2FE",
  onSkyTint: "#075985",
  grapeTint: "#F8E7C0",
  onGrapeTint: "#3A2A04",
  onSubject: "#FFFFFF",
  mascotEyes: "#1A1D1B",
  overlay: "rgba(20, 22, 21, 0.5)",
  /** Video placeholder gradient: intentionally identical in light and dark (repeated in `dark`). */
  videoFrom: "#033E3C",
  videoTo: "#056B67",
  /** Saturated fill behind white text and icons (tiles, bands). */
  subject: {
    science: "#047857",
    maths: "#1D4E89",
    english: "#C2410C",
    nepali: "#E11D48",
    social: "#0369A1",
    health: "#7C3AED",
  },
  /** Same hue as readable text or icon on a tint. */
  subjectText: {
    science: "#047857",
    maths: "#1D4E89",
    english: "#C2410C",
    nepali: "#BE123C",
    social: "#0369A1",
    health: "#6D28D9",
  },
  /** Staff and school portal palette, from the admin design boards. */
  admin: {
    page: "#F4F3EF",
    surface: "#FFFFFF",
    subtle: "#F7F6F2",
    border: "#E4E1D9",
    rule: "#ECEAE4",
    ink: "#1C1F1D",
    soft: "#5B615D",
    faint: "#6A706C",
    hint: "#9AA09C",
    quiet: "#3D433F",
    onTint: "#11532D",
    danger: "#B4233F",
    /** Secondary buttons, pill tracks and icon buttons on white. */
    chip: "#F1EFEA",
    /** Brand tint behind page icons and the current sub-item. */
    brandSoft: "#E7F0EA",
    okTint: "#E6F4EA",
    okInk: "#1D6B3C",
    warnTint: "#FDF1DC",
    warnInk: "#8A5300",
    badTint: "#FCE8EC",
    badInk: "#B4233F",
    /** Dark selection bar behind bulk actions. */
    inkBar: "#1C1F1D",
    note: "#FFF8EC",
    noteLine: "#F0DFC0",
    dashed: "#CDD0CC",
    dangerLine: "#FBD0D8",
    dangerSoft: "#FFF5F6",
  },
};

export type Palette = typeof light;

const dark: Palette = {
  background: "#121413",
  surface: "#1A1D1B",
  surfaceMuted: "#222523",
  canvas: "#1A1D1B",
  mist: "#222523",
  line: "#2C302D",
  text: "#F2F2EF",
  textMuted: "#B4B8B5",
  inkSoft: "#B4B8B5",
  border: "#2C302D",
  footer: "#0D0F0E",
  footerText: "#B4B8B5",
  primary: "#F2F2EF",
  primaryPressed: "#DADBD7",
  onPrimary: "#1A1D1B",
  primaryTint: "#2A2E2B",
  onPrimaryTint: "#F2F2EF",
  /** Forest band in dark too, so Paper text on it keeps contrast. */
  hero: "#11532D",
  reward: "#E9AB34",
  onReward: "#3A2A04",
  rewardTint: "#3A2A04",
  onRewardTint: "#F8E7C0",
  success: "#34D399",
  successTint: "#0F3D31",
  onSuccessTint: "#6EE7B7",
  danger: "#FB7185",
  dangerTint: "#4A1B2A",
  onDangerTint: "#FDA4AF",
  dangerFill: "#FB7185",
  onDangerFill: "#4C0519",
  skyTint: "#0C3550",
  onSkyTint: "#7DD3FC",
  grapeTint: "#3A2A04",
  onGrapeTint: "#F8E7C0",
  onSubject: "#FFFFFF",
  mascotEyes: "#1A1D1B",
  overlay: "rgba(0, 0, 0, 0.55)",
  // Same as light on purpose (see above); onSubject, mascotEyes and overlay repeat for the same reason.
  videoFrom: "#033E3C",
  videoTo: "#056B67",
  subject: {
    science: "#065F46",
    maths: "#1E3A6E",
    english: "#9A3412",
    nepali: "#BE123C",
    social: "#075985",
    health: "#6D28D9",
  },
  subjectText: {
    science: "#6EE7B7",
    maths: "#A9C4F0",
    english: "#FDBA74",
    nepali: "#FDA4AF",
    social: "#7DD3FC",
    health: "#C4B5FD",
  },
  admin: {
    page: "#121413",
    surface: "#1A1D1B",
    subtle: "#1F2220",
    border: "#2C302D",
    rule: "#252826",
    ink: "#F2F2EF",
    soft: "#B4B8B5",
    faint: "#8E938F",
    hint: "#6F7470",
    quiet: "#CDD0CC",
    onTint: "#F2F2EF",
    danger: "#FDA4AF",
    chip: "#252826",
    brandSoft: "#2A2E2B",
    okTint: "#0F3D31",
    okInk: "#6EE7B7",
    warnTint: "#3A2A04",
    warnInk: "#F8E7C0",
    badTint: "#4A1B2A",
    badInk: "#FDA4AF",
    inkBar: "#F2F2EF",
    note: "#3A2A04",
    noteLine: "#5A4310",
    dashed: "#3A3E3B",
    dangerLine: "#6B2436",
    dangerSoft: "#3A1621",
  },
};

export const color = { light, dark } as const;

export type ColorScheme = keyof typeof color;
export type SubjectId = keyof Palette["subject"];

/** 4-point scale. Tailwind's default spacing classes (`p-4` = 16) follow the same scale. */
export const space = [0, 4, 8, 12, 16, 24, 32, 48, 64] as const;

/** `card` is 24 and `sheet` 28 in the prototype; `full` is a pill. */
export const radius = {
  sm: 8,
  square: 10,
  md: 12,
  tile: 14,
  lg: 16,
  cell: 18,
  xl: 20,
  card: 24,
  sheet: 28,
  band: 32,
  piece: 3,
  full: 9999,
} as const;

/** Fixed control and tile heights from the prototype that the 4-point scale cannot express (52, 60, 88, 152). */
export const size = {
  button: 52,
  row: 60,
  search: 60,
  codeBox: 60,
  play: 68,
  toggle: 52,
  option: 88,
  tile: 152,
} as const;

/** Sorted by size; names are roles from the prototype. */
export const fontSize = {
  badge: 10,
  tag: 11,
  micro: 12,
  caption: 13,
  small: 14,
  body: 16,
  button: 17,
  section: 18,
  choice: 19,
  heading: 20,
  title: 22,
  greeting: 24,
  lead: 26,
  headline: 28,
  avatar: 30,
  timer: 32,
  display: 44,
} as const;

/** Line height as a multiple of the font size; Devanagari needs more room. */
export const lineHeight = { latin: 1.4, nepali: 1.6 } as const;

/** Baloo 2 weights as loaded by `@expo-google-fonts/baloo-2` (one family name per weight). */
export const fontFamily = {
  regular: "Baloo2_400Regular",
  medium: "Baloo2_500Medium",
  semibold: "Baloo2_600SemiBold",
  bold: "Baloo2_700Bold",
} as const;

/** Soft two-layer card shadow from the prototype; the dark scheme uses a stronger black. */
export const shadow = {
  light: "0 2px 0 rgba(2, 51, 48, 0.06), 0 8px 24px rgba(2, 51, 48, 0.08)",
  dark: "0 2px 0 rgba(0, 0, 0, 0.25), 0 8px 24px rgba(0, 0, 0, 0.3)",
} as const;

/** Console elevation (web only): cards, menus and side panels separate by shadow, not borders. */
export const consoleShadow = {
  soft: "0 1px 2px rgba(28, 31, 29, 0.04), 0 4px 16px rgba(28, 31, 29, 0.05)",
  menu: "0 8px 28px rgba(28, 31, 29, 0.12)",
  panel: "0 24px 64px rgba(28, 31, 29, 0.2)",
} as const;

/** Minimum touch target (accessibility). */
export const minTouchTarget = 48;

/** Flat colour names (the nested `subject` groups are read as `colors.subject.science`). */
export type ColorToken = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

/** Keys of a generated-file map, shared by the generator and the drift tests. */
export type GeneratedTarget = "webTheme" | "mobileCss" | "mobileTailwindTheme";
