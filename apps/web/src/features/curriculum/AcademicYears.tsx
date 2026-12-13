"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  DataTable,
  DataTableToolbar,
  SelectionBar,
  dataTableFeatures,
  TableCard,
  useClientPager,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { orderedYears, useAcademicYears, yearPlace } from "./curriculum-api";
import { kathmanduDate } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { YearForm } from "./YearForm";
import { YearRestDays } from "./YearRestDays";
import { yearsColumns, type YearRow } from "./years-columns";
import { useYearsTableStore } from "./years-table-store";

const emptyYears: YearRow[] = [];

export function AcademicYears() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const years = useAcademicYears();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const sorting = useYearsTableStore((s) => s.sorting);
  const setSorting = useYearsTableStore((s) => s.setSorting);
  const list = orderedYears(years.data ?? emptyYears);
  const editing = list.find((year) => year.id === editingId);

  const columns = useMemo(
    () =>
      yearsColumns({
        locale,
        translate,
        onEdit: (yearId) => {
          setEditingId(yearId);
          setAdding(false);
        },
      }),
    [locale, translate],
  );
  const currentYearId = list.find((year) => year.is_current)?.id ?? list[0]?.id;

  const table = useTable({
    features: dataTableFeatures,
    data: list,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });
  const pager = useClientPager(table);

  return (
    <section className="flex min-h-0 min-w-0 flex-col gap-4">
      {adding ? <YearForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <YearForm key={editing.id} year={editing} onDone={() => setEditingId(null)} />
      ) : null}

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="academic-years.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum"] })
          }
          actions={
            <>
              <AdminButton
                aria-expanded={adding}
                size="toolbar"
                onClick={() => {
                  setAdding((open) => !open);
                  setEditingId(null);
                }}
              >
                <AdminIcon name="plus" className="size-3.5" />
                {translate("admin.addYear")}
              </AdminButton>
            </>
          }
        />

        <QueryGate
          query={years}
          isEmpty={list.length === 0}
          emptyTitle="admin.emptyYears"
          emptyMessage="admin.emptyYearsBody"
        >
          <SelectionBar table={table} exportName="academic-years.csv" />
          <DataTable
            table={table}
            pageWindow={pager.pageWindow}
            footer={pager.footer}
            minWidth="min-w-190"
            fetching={years.isFetching && !years.isLoading}
            rowClassName={(row) =>
              yearPlace(row.original, kathmanduDate()) === "current" ? "bg-primary-tint" : undefined
            }
          />
        </QueryGate>
      </TableCard>
      <p className="text-caption text-admin-soft">{translate("admin.oneCurrentYear")}</p>
      {currentYearId ? <YearRestDays yearId={currentYearId} /> : null}
    </section>
  );
}
