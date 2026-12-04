"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { formatDay } from "@/lib/format";
import { SubjectActions } from "./SubjectActions";
import type { ListedSubject } from "./subjects-api";

type Availability = components["schemas"]["AvailabilityRead"];

const helper = createColumnHelper<DataTableFeatures, ListedSubject>();

function poolLabel(subject: ListedSubject): "compulsory" | "optional" | "none" {
  if (!subject.in_pool) return "none";
  return subject.pool_kind ?? "none";
}

export function subjectsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  availabilityFor: (subject: ListedSubject) => Availability | null;
  onChange: (subjectId: string) => void;
  onEdit: (subjectId: string) => void;
}) {
  const { locale, translate, availabilityFor, onChange, onEdit } = opts;
  return helper.columns([
    selectColumn<ListedSubject>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("curriculum_order", {
      header: translate("admin.order"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => (
        <span className="text-caption text-admin-soft tabular-nums">{info.getValue()}</span>
      ),
    }),
    helper.accessor("name", {
      header: translate("admin.subject"),
      enableSorting: true,
      cell: (info) => {
        const subject = info.row.original;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{info.getValue()}</span>
            {subject.retired_at ? (
              <span className="text-caption text-admin-soft">
                {translate("admin.retiredOn", {
                  date: formatDay(subject.retired_at, locale),
                })}
              </span>
            ) : null}
          </div>
        );
      },
    }),
    helper.accessor("code", {
      header: translate("admin.code"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => <span className="text-caption text-admin-soft">{info.getValue()}</span>,
    }),
    helper.accessor((row) => poolLabel(row), {
      id: "pool",
      header: translate("admin.inThePool"),
      enableSorting: false,
      cell: (info) => {
        const kind = info.getValue();
        return (
          <span className={kind === "none" ? "text-caption text-admin-soft" : "text-caption"}>
            {translate(
              kind === "compulsory"
                ? "admin.poolCompulsory"
                : kind === "optional"
                  ? "admin.poolOptional"
                  : "admin.notInPool",
            )}
          </span>
        );
      },
    }),
    helper.display({
      id: "readiness",
      header: translate("admin.readyForStudents"),
      cell: (info) => {
        const subject = info.row.original;
        const availability = availabilityFor(subject);
        const status = availability?.status ?? subject.availability;
        const readiness =
          status === "coming_soon" && availability?.expected_on
            ? translate("admin.availabilityFrom", {
                date: formatDay(availability.expected_on, locale),
              })
            : translate(
                status === "partial"
                  ? "admin.availabilityPartial"
                  : status === "coming_soon"
                    ? "admin.availabilitySoon"
                    : "admin.availabilityAvailable",
              );
        const tone = status === "partial" ? "reward" : status === "coming_soon" ? "sky" : "success";
        return <StatusPill tone={tone}>{readiness}</StatusPill>;
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <SubjectActions
          subject={info.row.original}
          onChange={() => onChange(info.row.original.id)}
          onEdit={() => onEdit(info.row.original.id)}
        />
      ),
    }),
  ]);
}
