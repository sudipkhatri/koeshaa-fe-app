import type { ReactNode } from "react";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";

/** An em dash for an empty value, so blank cells read as "nothing" rather than "missing". */
export function EmptyValue() {
  return (
    <span aria-hidden="true" className="text-admin-hint">
      —
    </span>
  );
}

/** Shows `value`, or an em dash when it is empty. */
export function TextCell({ value }: { value: ReactNode }) {
  return value === null || value === undefined || value === "" ? <EmptyValue /> : <>{value}</>;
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
  primary: "bg-admin-brand-soft text-admin-on-tint",
  reward: "bg-admin-warn-tint text-admin-warn-ink",
  success: "bg-admin-ok-tint text-admin-ok-ink",
  danger: "bg-admin-bad-tint text-admin-bad-ink",
  quiet: "bg-admin-chip text-admin-soft",
} as const;

const badgeDot: Partial<Record<keyof typeof badgeTone, string>> = {
  reward: "bg-admin-warn-ink",
  success: "bg-admin-ok-ink",
  danger: "bg-admin-bad-ink",
};

export type BadgeTone = keyof typeof badgeTone;

/** A rounded status pill, with a dot for status tones or an optional icon (roles, kinds, statuses). */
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
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-micro font-semibold whitespace-nowrap ${badgeTone[tone]}`}
    >
      {icon ? (
        <AdminIcon name={icon} className="size-3" />
      ) : badgeDot[tone] ? (
        <span aria-hidden="true" className={`size-1.5 rounded-full ${badgeDot[tone]}`} />
      ) : null}
      {children}
    </span>
  );
}

/** Yes / No as a green or red outlined badge. */
export function YesNoCell({ value, yes, no }: { value: boolean; yes: string; no: string }) {
  return <Badge tone={value ? "success" : "danger"}>{value ? yes : no}</Badge>;
}
