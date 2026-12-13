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
import { useGradeLevels } from "./curriculum-api";
import { GradeForm } from "./GradeForm";
import { gradesColumns, type GradeRow } from "./grades-columns";
import { useGradesTableStore } from "./grades-table-store";
import { QueryGate } from "@/components/admin/QueryGate";

const emptyGrades: GradeRow[] = [];

export function GradeLevels({
  includeRetired,
  onIncludeRetiredChange,
  adding,
  onAddingChange: setAdding,
}: {
  includeRetired: boolean;
  onIncludeRetiredChange: (next: boolean) => void;
  adding: boolean;
  onAddingChange: (next: boolean) => void;
}) {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const grades = useGradeLevels(includeRetired);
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
  const pager = useClientPager(table);

  return (
    <section className="flex min-h-0 min-w-0 flex-col gap-4">
      {adding ? <GradeForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <GradeForm key={editing.id} grade={editing} onDone={() => setEditingId(null)} />
      ) : null}

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="grades.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum"] })
          }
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
              <AdminButton size="toolbar" aria-expanded={adding} onClick={() => setAdding(!adding)}>
                <AdminIcon name="plus" className="size-3.5" />
                {translate("admin.addGrade")}
              </AdminButton>
            </>
          }
        />

        <QueryGate
          query={grades}
          isEmpty={list.length === 0}
          emptyTitle="admin.emptyGrades"
          emptyMessage="admin.emptyGradesBody"
        >
          <SelectionBar table={table} exportName="grades.csv" />
          <DataTable
            table={table}
            pageWindow={pager.pageWindow}
            footer={pager.footer}
            minWidth="min-w-150"
            fetching={grades.isFetching && !grades.isLoading}
          />
        </QueryGate>
      </TableCard>
    </section>
  );
}
