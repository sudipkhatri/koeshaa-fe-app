import type { ReactNode } from "react";

const pillTone = {
  primary: "border-primary/30 bg-primary-tint text-on-primary-tint",
  sky: "border-on-sky-tint/25 bg-sky-tint text-on-sky-tint",
  success: "border-success/40 bg-success-tint text-on-success-tint",
  danger: "border-danger/40 bg-danger-tint text-on-danger-tint",
  reward: "border-reward/40 bg-reward-tint text-on-reward-tint",
  quiet: "border-admin-border bg-admin-subtle text-admin-quiet",
} as const;

export type PillTone = keyof typeof pillTone;

/** A small outlined status badge; the same look as the data-table `Badge`. */
export function StatusPill({ children, tone }: { children: ReactNode; tone: PillTone }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-micro font-medium whitespace-nowrap ${pillTone[tone]}`}
    >
      {children}
    </span>
  );
}
