import type { ReactNode } from "react";

const pillTone = {
  primary: "bg-primary-tint text-admin-on-tint",
  sky: "bg-sky-tint text-on-sky-tint",
  success: "bg-success-tint text-on-success-tint",
  danger: "bg-danger-tint text-on-danger-tint",
  reward: "bg-reward-tint text-on-reward-tint",
  quiet: "bg-admin-rule text-admin-quiet",
} as const;

export type PillTone = keyof typeof pillTone;

export function StatusPill({ children, tone }: { children: ReactNode; tone: PillTone }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.75 text-micro font-semibold whitespace-nowrap ${pillTone[tone]}`}
    >
      {children}
    </span>
  );
}
