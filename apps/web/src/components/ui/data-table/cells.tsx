import type { ReactNode } from "react";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";

function EmptyValue() {
  return (
    <span aria-hidden="true" className="text-admin-hint">
      —
    </span>
  );
}

/** An email (or other identifier) with a leading icon, cut short with an ellipsis. */
export function IconTextCell({ icon, value }: { icon: AdminIconName; value: string | null }) {
  if (!value) return <EmptyValue />;
  return (
    <span className="inline-flex max-w-60 items-center gap-1.5" title={value}>
      <AdminIcon name={icon} className="size-3.5 shrink-0 text-admin-faint" />
      <span className="truncate">{value}</span>
    </span>
  );
}

const badgeTone = {
  primary: "border-primary/30 bg-primary-tint text-on-primary-tint",
  reward: "border-reward/40 bg-reward-tint text-on-reward-tint",
  success: "border-success/40 bg-success-tint text-on-success-tint",
  danger: "border-danger/40 bg-danger-tint text-on-danger-tint",
  quiet: "border-admin-border bg-admin-subtle text-admin-quiet",
} as const;

export type BadgeTone = keyof typeof badgeTone;

/** A small outlined badge, optionally with an icon (roles, kinds, statuses). */
export function Badge({
  tone = "quiet",
  icon,
  children,
}: {
  tone?: BadgeTone;
  icon?: AdminIconName;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-micro font-medium whitespace-nowrap ${badgeTone[tone]}`}
    >
      {icon ? <AdminIcon name={icon} className="size-3" /> : null}
      {children}
    </span>
  );
}
