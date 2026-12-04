"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { yearPlace, type YearPlace } from "./curriculum-api";
import { formatDay, kathmanduDate } from "@/lib/format";
import { YearActions } from "./YearActions";

export type YearRow = components["schemas"]["AcademicYearRead"];

const helper = createColumnHelper<DataTableFeatures, YearRow>();

const placeTone: Record<YearPlace, PillTone> = {
  current: "success",
  next: "sky",
  past: "quiet",
};

const placeKey = {
  current: "admin.yearPlace.current",
  next: "admin.yearPlace.next",
  past: "admin.yearPlace.past",
} as const satisfies Record<YearPlace, MessageKey>;

export function yearsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  onEdit: (yearId: string) => void;
}) {
  const { locale, translate, onEdit } = opts;
  return helper.columns([
    selectColumn<YearRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("label", {
      header: translate("admin.year"),
      enableSorting: true,
      cell: (info) => <span className="font-semibold">{info.getValue()}</span>,
    }),
    helper.accessor((row) => row.starts_on, {
      id: "runs",
      header: translate("admin.runs"),
      enableSorting: true,
      cell: (info) => {
        const year = info.row.original;
        return (
          <span className="text-caption tabular-nums">
            {translate("admin.runsRange", {
              start: formatDay(year.starts_on, locale),
              end: formatDay(year.ends_on, locale),
            })}
          </span>
        );
      },
    }),
    helper.accessor((row) => yearPlace(row, kathmanduDate()), {
      id: "status",
      header: translate("admin.status"),
      enableSorting: true,
      cell: (info) => {
        const place = info.getValue();
        return <StatusPill tone={placeTone[place]}>{translate(placeKey[place])}</StatusPill>;
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <YearActions year={info.row.original} onEdit={() => onEdit(info.row.original.id)} />
      ),
    }),
  ]);
}
