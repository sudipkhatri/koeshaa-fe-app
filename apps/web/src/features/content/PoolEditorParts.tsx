"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale } from "@keoshaa/i18n";
import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import { formatDay } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import { poolChange, type PoolKind, type PoolVersion } from "./pool-api";

export type Subject = components["schemas"]["SubjectRead"];
type PoolItemRead = PoolVersion["items"][number];

export function named(names: ReadonlyMap<string, string>, ids: string[], locale: Locale): string {
  return new Intl.ListFormat(locale === "ne" ? "ne" : "en", {
    style: "long",
    type: "conjunction",
  }).format(ids.map((id) => names.get(id) ?? id));
}

export function PublishDiff({
  change,
  names,
  locale,
}: {
  change: ReturnType<typeof poolChange>;
  names: ReadonlyMap<string, string>;
  locale: Locale;
}) {
  const { translate } = useMessages();
  const samePick = change.pickFrom === null || change.pickFrom === change.pickTo;
  const quiet =
    change.added.length === 0 &&
    change.removed.length === 0 &&
    change.moved.length === 0 &&
    samePick;
  if (quiet)
    return <p className="text-caption text-admin-soft">{translate("admin.nothingChanged")}</p>;
  return (
    <span className="flex flex-col items-end gap-1 text-caption text-admin-soft">
      {change.added.length > 0 ? (
        <span>
          {translate("admin.addedSubjects", { names: named(names, change.added, locale) })}
        </span>
      ) : null}
      {change.removed.length > 0 ? (
        <span>
          {translate("admin.removedSubjects", { names: named(names, change.removed, locale) })}
        </span>
      ) : null}
      {change.moved.length > 0 ? (
        <span>
          {translate("admin.movedSubjects", { names: named(names, change.moved, locale) })}
        </span>
      ) : null}
      {!samePick && change.pickFrom !== null ? (
        <span>
          {translate("admin.pickChanged", {
            from: String(change.pickFrom),
            to: String(change.pickTo),
          })}
        </span>
      ) : null}
    </span>
  );
}

export function PickField({
  required,
  onSave,
}: {
  required: number;
  onSave: (pick: string) => void;
}) {
  const { translate } = useMessages();
  const [pick, setPick] = useState(String(required));
  return (
    <label className="inline-flex items-center gap-2 text-caption">
      {translate("admin.mustPick")}
      <input
        type="number"
        min={0}
        value={pick}
        onChange={(event) => setPick(event.target.value)}
        onBlur={() => onSave(pick)}
        className="w-16 rounded-square border border-admin-border bg-admin-subtle px-2 text-center text-small text-admin-ink md:h-8"
      />
    </label>
  );
}

/** One group of a pool (everyone takes / they choose), with edit buttons only when `onKind` is given. */
export function ItemGroup({
  title,
  aside,
  items,
  busy = false,
  onKind,
  onRemove,
}: {
  title: string;
  aside?: React.ReactNode;
  items: PoolItemRead[];
  busy?: boolean;
  onKind?: (subjectId: string, kind: PoolKind) => void;
  onRemove?: (subjectId: string) => void;
}) {
  const { translate } = useMessages();
  return (
    <div className="flex flex-col gap-1 px-5 pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="min-w-0 grow text-caption font-semibold text-admin-soft uppercase">
          {title} · {items.length}
        </h3>
        {aside}
      </div>
      {items.length === 0 ? (
        <p className="py-3 text-caption text-admin-soft">{translate("admin.poolGroupEmpty")}</p>
      ) : (
        <ul>
          {items.map((item) => {
            const other: PoolKind = item.kind === "compulsory" ? "optional" : "compulsory";
            return (
              <li
                key={item.subject_id}
                className="flex flex-wrap items-center gap-2.5 border-b border-admin-rule py-2.5 last:border-b-0"
              >
                <span className="min-w-0 grow">
                  <span className="font-semibold">{item.name}</span>{" "}
                  <span className="text-caption text-admin-soft">{item.code}</span>
                </span>
                {item.retired ? (
                  <StatusPill tone="danger">{translate("admin.retiredLabel")}</StatusPill>
                ) : null}
                <ReadyPill item={item} />
                {onKind ? (
                  <AdminButton
                    tone="quiet"
                    size="sm"
                    disabled={busy}
                    onClick={() => onKind(item.subject_id, other)}
                  >
                    {translate(
                      other === "optional" ? "admin.makeOptional" : "admin.makeCompulsory",
                    )}
                  </AdminButton>
                ) : null}
                {onRemove ? (
                  <AdminButton
                    tone="dangerQuiet"
                    size="sm"
                    disabled={busy}
                    onClick={() => onRemove(item.subject_id)}
                  >
                    {translate("admin.remove")}
                  </AdminButton>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const readyTone: Record<PoolItemRead["availability"], PillTone> = {
  available: "success",
  partial: "reward",
  coming_soon: "sky",
};

export function ReadyPill({ item }: { item: Pick<PoolItemRead, "availability" | "expected_on"> }) {
  const { locale, translate } = useMessages();
  const label =
    item.availability === "coming_soon" && item.expected_on
      ? translate("admin.availabilityFrom", { date: formatDay(item.expected_on, locale) })
      : translate(
          item.availability === "partial"
            ? "admin.availabilityPartial"
            : item.availability === "coming_soon"
              ? "admin.availabilitySoon"
              : "admin.availabilityAvailable",
        );
  return <StatusPill tone={readyTone[item.availability]}>{label}</StatusPill>;
}

const stateTone: Record<PoolVersion["state"], PillTone> = {
  draft: "reward",
  live: "success",
  next: "sky",
  past: "quiet",
};

export function StatePill({ state }: { state: PoolVersion["state"] }) {
  const { translate } = useMessages();
  return <StatusPill tone={stateTone[state]}>{translate(`admin.poolState.${state}`)}</StatusPill>;
}
