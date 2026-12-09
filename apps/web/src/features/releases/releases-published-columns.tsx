"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { formatDay } from "@/lib/format";
import { PublishedByCell } from "./PublishedByCell";
import { PublishedReleaseActions } from "./PublishedReleaseActions";
import type { Course, Release } from "./releases-api";

export type PublishedReleaseRow = Release;

const helper = createColumnHelper<DataTableFeatures, PublishedReleaseRow>();

export function releasesPublishedColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  subjectId: string;
  courses: Course[];
  coursesReady: boolean;
}) {
  const { locale, translate, subjectId, courses, coursesReady } = opts;
  return helper.columns([
    helper.accessor("version", {
      header: translate("admin.version"),
      enableSorting: true,
      sortDescFirst: true,
      cell: (info) => (
        <>
          <span className="font-semibold">
            {translate("admin.versionLabel", { version: String(info.getValue()) })}
          </span>
          {info.row.original.is_pinned ? (
            <span className="ml-1.5">
              <StatusPill tone="success">{translate("admin.releasePinned")}</StatusPill>
            </span>
          ) : null}
        </>
      ),
    }),
    helper.accessor((row) => row.published_at ?? "", {
      id: "published",
      header: translate("admin.releasePublishedCol"),
      enableSorting: true,
      sortDescFirst: true,
      cell: (info) => (
        <span className="text-caption tabular-nums">
          {info.getValue() ? formatDay(info.getValue(), locale) : "—"}
        </span>
      ),
    }),
    helper.display({
      id: "by",
      header: translate("admin.by"),
      cell: (info) => <PublishedByCell userId={info.row.original.published_by} />,
    }),
    helper.accessor((row) => row.notes?.trim() ?? "", {
      id: "notes",
      header: translate("admin.releaseNotes"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => (
        <span className="text-caption text-admin-soft">{info.getValue() || "—"}</span>
      ),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <PublishedReleaseActions
          release={info.row.original}
          subjectId={subjectId}
          courses={courses}
          coursesReady={coursesReady}
        />
      ),
    }),
  ]);
}
