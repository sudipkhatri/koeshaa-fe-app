"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale } from "@keoshaa/i18n";
import { useState } from "react";
import { useMessages } from "@/lib/locale";
import { AdminButton } from "@/components/admin/AdminButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDay } from "@/lib/format";
import { poolChange, type PoolKind, type PoolVersion } from "./pool-api";

export type Subject = components["schemas"]["SubjectRead"];
export type Availability = components["schemas"]["AvailabilityRead"];

export function named(subjects: Subject[], ids: string[], locale: Locale): string {
  const labels = ids.map((id) => subjects.find((subject) => subject.id === id)?.name ?? id);
  return new Intl.ListFormat(locale === "ne" ? "ne" : "en", {
    style: "long",
    type: "conjunction",
  }).format(labels);
}

export function PublishDiff({
  change,
  subjects,
  locale,
}: {
  change: ReturnType<typeof poolChange>;
  subjects: Subject[];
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
          {translate("admin.addedSubjects", { names: named(subjects, change.added, locale) })}
        </span>
      ) : null}
      {change.removed.length > 0 ? (
        <span>
          {translate("admin.removedSubjects", { names: named(subjects, change.removed, locale) })}
        </span>
      ) : null}
      {change.moved.length > 0 ? (
        <span>
          {translate("admin.movedSubjects", { names: named(subjects, change.moved, locale) })}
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
        className="w-16 rounded-lg border border-admin-border bg-admin-surface px-2 text-center text-small text-admin-ink md:h-8"
      />
    </label>
  );
}

export function PoolList({
  title,
  ...rest
}: {
  title: string;
  kind: PoolKind;
  items: PoolVersion["items"];
  subjects: Subject[];
  availability: Availability[];
  busy: boolean;
  onKind: (subjectId: string, kind: PoolKind) => void;
  onRemove: (subjectId: string) => void;
}) {
  return (
    <div className="px-5 pt-4.5">
      <p className="mb-2.5 text-micro font-semibold tracking-widest text-admin-soft uppercase">
        {title}
      </p>
      <ItemList {...rest} />
    </div>
  );
}

export function ItemList({
  kind,
  items,
  subjects,
  availability,
  busy,
  onKind,
  onRemove,
}: {
  kind: PoolKind;
  items: PoolVersion["items"];
  subjects: Subject[];
  availability: Availability[];
  busy: boolean;
  onKind: (subjectId: string, kind: PoolKind) => void;
  onRemove: (subjectId: string) => void;
}) {
  const { locale, translate } = useMessages();
  if (items.length === 0) return <p className="pb-3 text-caption text-admin-soft">—</p>;
  return (
    <ul>
      {items.map((item) => {
        const subject = subjects.find((entry) => entry.id === item.subject_id);
        const ready = availability.find((entry) => entry.subject_id === item.subject_id);
        const other: PoolKind = kind === "compulsory" ? "optional" : "compulsory";
        return (
          <li
            key={item.subject_id}
            className="flex flex-wrap items-center gap-2.5 border-b border-admin-rule py-2.75 last:border-b-0"
          >
            <span className="min-w-0 grow font-semibold">
              {subject?.name ?? item.subject_id}{" "}
              <span className="text-caption font-normal text-admin-soft">
                {subject?.code ?? ""}
              </span>
            </span>
            <ReadyPill ready={ready ?? null} locale={locale} />
            <AdminButton
              tone="quiet"
              size="sm"
              disabled={busy}
              onClick={() => onKind(item.subject_id, other)}
            >
              {translate(other === "optional" ? "admin.makeOptional" : "admin.makeCompulsory")}
            </AdminButton>
            <AdminButton
              tone="dangerQuiet"
              size="sm"
              disabled={busy}
              onClick={() => onRemove(item.subject_id)}
            >
              {translate("admin.remove")}
            </AdminButton>
          </li>
        );
      })}
    </ul>
  );
}

export function ReadyPill({ ready, locale }: { ready: Availability | null; locale: Locale }) {
  const { translate } = useMessages();
  if (!ready) return <span className="text-caption text-admin-soft">—</span>;
  const soon = ready.status === "coming_soon" && ready.expected_on;
  const label = soon
    ? translate("admin.availabilityFrom", { date: formatDay(ready.expected_on ?? "", locale) })
    : translate(
        ready.status === "partial"
          ? "admin.availabilityPartial"
          : ready.status === "coming_soon"
            ? "admin.availabilitySoon"
            : "admin.availabilityAvailable",
      );
  const tone =
    ready.status === "partial" ? "reward" : ready.status === "coming_soon" ? "sky" : "success";
  return <StatusPill tone={tone}>{label}</StatusPill>;
}
