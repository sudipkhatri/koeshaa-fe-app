"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import { DataTable, TablePager, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import type { Course, Release } from "./releases-api";
import { releasesPublishedColumns, type PublishedReleaseRow } from "./releases-published-columns";
import { useReleasesPublishedStore } from "./releases-published-store";

const emptyReleases: PublishedReleaseRow[] = [];

export function PublishedTable({
  subjectId,
  releases,
  courses,
  coursesReady,
}: {
  subjectId: string;
  releases: Release[];
  courses: Course[];
  coursesReady: boolean;
}) {
  const { locale, translate } = useMessages();
  const pageSize = useReleasesPublishedStore((s) => s.pageSize);
  const offset = useReleasesPublishedStore((s) => s.offset);
  const sorting = useReleasesPublishedStore((s) => s.sorting);
  const setPageSize = useReleasesPublishedStore((s) => s.setPageSize);
  const setOffset = useReleasesPublishedStore((s) => s.setOffset);
  const setSorting = useReleasesPublishedStore((s) => s.setSorting);

  const total = releases.length;
  const data = total === 0 ? emptyReleases : releases;
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + pageSize, total);
  const shown = Math.max(0, end - offset);
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const pageIndex = Math.floor(offset / pageSize);

  const columns = useMemo(
    () =>
      releasesPublishedColumns({
        locale,
        translate,
        subjectId,
        courses,
        coursesReady,
      }),
    [courses, coursesReady, locale, subjectId, translate],
  );

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  if (total === 0) {
    return (
      <section className="rounded-xl border border-admin-border bg-admin-surface px-5 py-8 text-center">
        <h2 className="text-body font-semibold">{translate("admin.emptyPublished")}</h2>
        <p className="mt-1 text-caption text-admin-soft">{translate("admin.emptyPublishedBody")}</p>
      </section>
    );
  }

  return (
    <DataTable
      table={table}
      minWidth="min-w-190"
      pageWindow={{ offset, size: pageSize }}
      rowClassName={(row) => (row.original.is_pinned ? "bg-primary-tint" : undefined)}
      footer={
        <TablePager
          shown={shown}
          pageSize={pageSize}
          pending={false}
          hasPrevious={offset > 0}
          hasNext={end < total}
          pageIndex={pageIndex}
          pageCount={pageCount}
          onPage={(next) => setOffset(next * pageSize)}
          onPageSize={setPageSize}
          onPrevious={() => setOffset(Math.max(0, offset - pageSize))}
          onNext={() => setOffset(offset + pageSize)}
          summary={
            <p className="text-caption text-admin-soft tabular-nums">
              {translate("admin.showingRange", {
                start: String(start),
                end: String(end),
                total: String(total),
              })}
            </p>
          }
        />
      }
    />
  );
}
