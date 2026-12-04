"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";

import { formatDay } from "@/lib/format";
import { GradeActions } from "./GradeActions";

export type GradeRow = components["schemas"]["GradeLevelRead"];

const helper = createColumnHelper<DataTableFeatures, GradeRow>();

export function gradesColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  onEdit: (gradeId: string) => void;
}) {
  const { locale, translate, onEdit } = opts;
  return helper.columns([
    selectColumn<GradeRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("sort_order", {
      header: translate("admin.order"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => (
        <span className="text-caption text-admin-soft tabular-nums">{info.getValue()}</span>
      ),
    }),
    helper.accessor("name", {
      header: translate("admin.grade"),
      enableSorting: true,
      cell: (info) => {
        const grade = info.row.original;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{info.getValue()}</span>
            {grade.retired_at ? (
              <span className="text-caption text-admin-soft">
                {translate("admin.retiredOn", { date: formatDay(grade.retired_at, locale) })}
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
    helper.accessor("has_streams", {
      id: "streams",
      header: translate("admin.streams"),
      enableSorting: true,
      cell: (info) => (
        <span className={info.getValue() ? "font-semibold text-primary" : "text-admin-soft"}>
          {translate(info.getValue() ? "admin.streamYes" : "admin.streamNo")}
        </span>
      ),
    }),
    helper.accessor((row) => row.final_exam_name || "", {
      id: "finalExam",
      header: translate("admin.finalExam"),
      enableSorting: false,
      cell: (info) => info.getValue() || "—",
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <GradeActions grade={info.row.original} onEdit={() => onEdit(info.row.original.id)} />
      ),
    }),
  ]);
}
