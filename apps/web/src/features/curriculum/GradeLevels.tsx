"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  DataTable,
  DataTableToolbar,
  SelectionBar,
  dataTableFeatures,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { useGradeLevels } from "./curriculum-api";
import { GradeForm } from "./GradeForm";
import { gradesColumns, type GradeRow } from "./grades-columns";
import { useGradesTableStore } from "./grades-table-store";
import { QueryGate } from "@/components/admin/QueryGate";

const emptyGrades: GradeRow[] = [];

export function GradeLevels({
  includeRetired,
  onIncludeRetiredChange,
}: {
  includeRetired: boolean;
  onIncludeRetiredChange: (next: boolean) => void;
}) {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const grades = useGradeLevels(includeRetired);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const sorting = useGradesTableStore((s) => s.sorting);
  const setSorting = useGradesTableStore((s) => s.setSorting);
  const list = useMemo(
    () =>
      [...(grades.data ?? emptyGrades)].sort((left, right) => left.sort_order - right.sort_order),
    [grades.data],
  );
  const editing = list.find((grade) => grade.id === editingId);

  const columns = useMemo(
    () =>
      gradesColumns({
        locale,
        translate,
        onEdit: (gradeId) => {
          setEditingId(gradeId);
          setAdding(false);
        },
      }),
    [locale, translate],
  );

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

  return (
    <section className="flex min-w-0 grow basis-110 flex-col gap-2.5">
      <DataTableToolbar
        table={table}
        exportName="grades.csv"
        onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum"] })}
        filters={<h2 className="text-body font-semibold">{translate("admin.gradeLevels")}</h2>}
        actions={
          <>
            <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={includeRetired}
                onChange={(event) => onIncludeRetiredChange(event.target.checked)}
              />
              <span className="text-caption">{translate("admin.showRetired")}</span>
            </label>
            <AdminButton
              tone="quiet"
              aria-expanded={adding}
              onClick={() => {
                setAdding((open) => !open);
                setEditingId(null);
              }}
            >
              <AdminIcon name="plus" className="size-4" />
              {translate("admin.addGrade")}
            </AdminButton>
          </>
        }
      />
      {adding ? <GradeForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <GradeForm key={editing.id} grade={editing} onDone={() => setEditingId(null)} />
      ) : null}
      <QueryGate
        query={grades}
        isEmpty={list.length === 0}
        emptyTitle="admin.emptyGrades"
        emptyMessage="admin.emptyGradesBody"
      >
        <SelectionBar table={table} exportName="grades.csv" />
        <DataTable
          table={table}
          minWidth="min-w-150"
          fetching={grades.isFetching && !grades.isLoading}
        />
      </QueryGate>
      <p className="text-caption text-admin-soft">{translate("admin.retireNotDeleteNote")}</p>
    </section>
  );
}
