"use client";

import type { ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import {
  DataTable,
  TablePager,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminButtonLink } from "@/components/admin/AdminButton";
import { ContentNewPanel } from "./ContentNewPanel";
import { ApiNote } from "@/components/admin/ApiNote";
import { AdminPage } from "@/components/admin/AdminPage";
import { ADMIN_PERM, useAdminCapabilities } from "@/features/admin";
import { contentColumns, type CourseRow } from "./content-columns";
import { useCourses, useWaitingEdits } from "./content-api";
import { useContentTableStore } from "./content-table-store";
import { ContentToolsPanel } from "./ContentToolsPanel";
import { OpenReviewsPanel } from "./OpenReviewsPanel";
import { useAcademicYears, useGradeLevels, useSubjectDirectory } from "@/features/curriculum";
import { QueryGate } from "@/components/admin/QueryGate";

type Year = components["schemas"]["AcademicYearRead"];

const emptyCourses: CourseRow[] = [];

/** Content; `adding` (from `/admin/content/new`) opens the add-question panel. */
export function ContentScreen({ adding = false }: { adding?: boolean }) {
  const { translate } = useMessages();
  const capabilities = useAdminCapabilities();
  const canReadContent = capabilities.hasPermission(ADMIN_PERM.contentRead);
  const canManageContent = capabilities.hasPermission(ADMIN_PERM.contentManage);
  const years = useAcademicYears();
  const waiting = useWaitingEdits();
  const yearChoice = useContentTableStore((s) => s.yearChoice);
  const setYearChoice = useContentTableStore((s) => s.setYearChoice);
  const current = years.data?.find((year) => year.is_current) ?? years.data?.[0];
  const yearId = yearChoice ?? current?.id ?? "";

  return (
    <AdminPage
      icon="content"
      title={translate("admin.content")}
      description={translate("admin.contentSubtitle")}
    >
      <QueryGate
        query={years}
        isEmpty={years.isSuccess && (years.data?.length ?? 0) === 0}
        emptyTitle="admin.emptyYears"
        emptyMessage="admin.emptyYearsBody"
      >
        <OpenReviewsPanel />
        <YearFilter years={years.data ?? []} yearId={yearId} onYear={setYearChoice} />
        <CourseTable
          yearId={yearId}
          actions={
            <>
              {canReadContent ? (
                <AdminButtonLink href="/admin/content/changes" tone="quiet" size="toolbar">
                  {translate("admin.pendingEdits")}
                  {waiting.data !== undefined ? (
                    <span className="rounded-full bg-reward-tint px-1.5 text-tag font-semibold text-on-reward-tint">
                      {waiting.data ?? "—"}
                    </span>
                  ) : null}
                </AdminButtonLink>
              ) : null}
              {canReadContent ? (
                <AdminButtonLink href="/admin/content/demo-sets" tone="quiet" size="toolbar">
                  {translate("admin.demoSets")}
                </AdminButtonLink>
              ) : null}
              {canManageContent ? (
                <AdminButtonLink href="/admin/content/new" size="toolbar">
                  <AdminIcon name="plus" className="size-3.5" />
                  {translate("admin.addContent")}
                </AdminButtonLink>
              ) : null}
            </>
          }
        />
        <section className="flex flex-col gap-2 rounded-2xl bg-admin-surface shadow-soft px-5 py-4">
          <h2 className="text-caption font-semibold text-admin-ink">
            {translate("admin.contentPagesTitle")}
          </h2>
          <p>{translate("admin.contentPagesBody")}</p>
          <ApiNote what={translate("admin.contentNamesNote")} />
        </section>
        {canManageContent ? <ContentToolsPanel /> : null}
      </QueryGate>
      {adding && canManageContent ? <AddQuestionRoute /> : null}
    </AdminPage>
  );
}

function YearFilter({
  years,
  yearId,
  onYear,
}: {
  years: Year[];
  yearId: string;
  onYear: (yearId: string) => void;
}) {
  const { translate } = useMessages();
  return (
    <div className="flex flex-wrap items-end gap-3.5 rounded-2xl bg-admin-surface shadow-soft px-4.5 py-3.5">
      <ChoiceField
        label={translate("admin.contentYear")}
        value={yearId}
        onChange={(event) => onYear(event.target.value)}
      >
        {years.map((year) => (
          <option key={year.id} value={year.id}>
            {year.is_current ? translate("admin.yearCurrent", { label: year.label }) : year.label}
          </option>
        ))}
      </ChoiceField>
      <p className="mb-2 min-w-0 grow basis-70 text-caption text-admin-soft">
        {translate("admin.contentYearNote")}
      </p>
    </div>
  );
}

function CourseTable({ yearId, actions }: { yearId: string; actions: ReactNode }) {
  const queryClient = useQueryClient();
  const { locale, translate } = useMessages();
  const pageSize = useContentTableStore((s) => s.pageSize);
  const offset = useContentTableStore((s) => s.offset);
  const sorting = useContentTableStore((s) => s.sorting);
  const setPageSize = useContentTableStore((s) => s.setPageSize);
  const setOffset = useContentTableStore((s) => s.setOffset);
  const setSorting = useContentTableStore((s) => s.setSorting);
  const courses = useCourses(yearId, pageSize, offset);
  const subjects = useSubjectDirectory();
  const grades = useGradeLevels();
  const items = courses.data?.items ?? emptyCourses;
  const total = courses.data?.total ?? 0;
  const start = items.length === 0 ? 0 : offset + 1;
  const end = offset + items.length;
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const pageIndex = Math.floor(offset / pageSize);

  const columns = useMemo(
    () =>
      contentColumns({
        locale,
        translate,
        subjectFor: (subjectId) => subjects.data?.find((item) => item.id === subjectId),
        gradeNameFor: (subjectId) => {
          const subject = subjects.data?.find((item) => item.id === subjectId);
          return grades.data?.find((grade) => grade.id === subject?.grade_level_id)?.name;
        },
      }),
    [grades.data, locale, subjects.data, translate],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: items,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <>
      <SelectionBar table={table} exportName="content.csv" />

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="content.csv"
          actions={actions}
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "content"] })}
        />

        <QueryGate
          query={courses}
          isEmpty={courses.isSuccess && items.length === 0}
          emptyTitle="admin.emptyContent"
          emptyMessage="admin.emptyContentBody"
        >
          <DataTable
            table={table}
            minWidth="min-w-235"
            fetching={courses.isFetching && !courses.isLoading}
            footer={
              <TablePager
                shown={items.length}
                pageSize={pageSize}
                pending={courses.isFetching}
                hasPrevious={offset > 0}
                hasNext={end < total}
                pageIndex={pageIndex}
                pageCount={pageCount}
                onPage={(page) => setOffset(page * pageSize)}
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
        </QueryGate>
      </TableCard>
    </>
  );
}

function AddQuestionRoute() {
  const router = useRouter();
  return <ContentNewPanel onClose={() => router.push("/admin/content")} />;
}
