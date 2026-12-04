"use client";

import type { ReactTable, RowData } from "@tanstack/react-table";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { downloadCsv, tableToCsv } from "./export-csv";
import type { DataTableFeatures } from "./table-features";

export interface SelectionAction<TData> {
  label: string;
  icon: AdminIconName;
  danger?: boolean;
  pending?: boolean;
  onRun: (rows: TData[]) => void;
}

/** Floating bar while rows are selected: count, the table's actions, Export, and clear. */
export function SelectionBar<TData extends RowData>({
  table,
  actions = [],
  exportName,
}: {
  table: ReactTable<DataTableFeatures, TData>;
  actions?: SelectionAction<TData>[];
  exportName?: string;
}) {
  const { translate } = useMessages();
  const rows = table.getSelectedRowModel().rows;
  if (rows.length === 0) return null;
  const items = rows.map((row) => row.original);
  const button =
    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-caption font-semibold hover:bg-admin-page disabled:cursor-wait disabled:opacity-50";

  return (
    <div
      role="toolbar"
      aria-label={translate("admin.selectionActions")}
      className="fixed bottom-16 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-1 rounded-2xl border border-admin-border bg-admin-surface p-1.5 shadow-card"
    >
      <p className="inline-flex items-center gap-1.5 px-2.5 text-caption">
        <AdminIcon name="check" className="size-4 text-primary" />
        <span className="font-semibold tabular-nums">
          {translate("admin.selectedRows", { count: rows.length })}
        </span>
      </p>
      <span aria-hidden="true" className="h-6 w-px bg-admin-border" />
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.pending}
          className={`${button} ${action.danger ? "text-admin-danger" : "text-admin-ink"}`}
          onClick={() => action.onRun(items)}
        >
          <AdminIcon name={action.icon} className="size-4" />
          {action.label}
        </button>
      ))}
      {exportName ? (
        <button
          type="button"
          className={`${button} text-admin-ink`}
          onClick={() => downloadCsv(tableToCsv(table), exportName)}
        >
          <AdminIcon name="arrowDown" className="size-4" />
          {translate("admin.exportSelected")}
        </button>
      ) : null}
      <span aria-hidden="true" className="h-6 w-px bg-admin-border" />
      <button
        type="button"
        aria-label={translate("admin.clearSelectionRows")}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink"
        onClick={() => table.resetRowSelection()}
      >
        <AdminIcon name="close" className="size-4" />
      </button>
    </div>
  );
}
