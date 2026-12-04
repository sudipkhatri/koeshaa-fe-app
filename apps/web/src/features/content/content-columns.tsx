"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { courseTone } from "./content-api";
import { CourseReleaseCell } from "./CourseReleaseCell";
import { formatDay } from "@/lib/format";

export type CourseRow = components["schemas"]["CourseRead"];
type Subject = components["schemas"]["SubjectRead"];

const helper = createColumnHelper<DataTableFeatures, CourseRow>();

export function contentColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  subjectFor: (subjectId: string) => Subject | undefined;
  gradeNameFor: (subjectId: string) => string | undefined;
}) {
  const { locale, translate, subjectFor, gradeNameFor } = opts;
  return helper.columns([
    selectColumn<CourseRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("subject_id", {
      id: "subject",
      header: translate("admin.subject"),
      enableSorting: false,
      cell: (info) => {
        const subject = subjectFor(info.getValue());
        const gradeName = gradeNameFor(info.getValue());
        const title = subject
          ? gradeName
            ? `${subject.name} · ${gradeName}`
            : subject.name
          : info.getValue();
        return <span className="font-semibold">{title}</span>;
      },
    }),
    helper.display({
      id: "release",
      header: translate("admin.showingColumn"),
      cell: (info) => <CourseReleaseCell course={info.row.original} />,
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: false,
      cell: (info) => {
        const status = info.getValue();
        const statusKey =
          status.toLowerCase() === "live"
            ? "admin.contentLive"
            : status.toLowerCase() === "scheduled"
              ? "admin.contentScheduled"
              : status.toLowerCase() === "draft"
                ? "admin.contentDraft"
                : null;
        return (
          <StatusPill tone={courseTone(status)}>
            {statusKey ? translate(statusKey) : status}
          </StatusPill>
        );
      },
    }),
    helper.accessor("visibility", {
      header: translate("admin.whoSeesIt"),
      enableSorting: false,
      cell: (info) => {
        const visibility = info.getValue().toLowerCase();
        const audience =
          visibility === "everyone"
            ? "admin.seesEveryone"
            : visibility === "staff" || visibility === "staff_only"
              ? "admin.seesStaff"
              : null;
        return (
          <span className="text-caption">{audience ? translate(audience) : info.getValue()}</span>
        );
      },
    }),
    helper.accessor((row) => `${row.starts_on ?? ""}|${row.ends_on ?? ""}`, {
      id: "runs",
      header: translate("admin.runs"),
      enableSorting: false,
      cell: (info) => {
        const course = info.row.original;
        const range =
          course.starts_on && course.ends_on
            ? translate("admin.runsRange", {
                start: formatDay(course.starts_on, locale),
                end: formatDay(course.ends_on, locale),
              })
            : null;
        return (
          <span className={range ? "text-caption tabular-nums" : "text-caption text-admin-soft"}>
            {range ?? translate("admin.notSet")}
          </span>
        );
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: () => (
        <Link href="/admin/releases" className="text-caption font-semibold text-primary">
          {translate("admin.changeVersion")}
        </Link>
      ),
    }),
  ]);
}
