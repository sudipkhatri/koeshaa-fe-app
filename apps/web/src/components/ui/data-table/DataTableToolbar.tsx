"use client";

import type { ReactTable, RowData } from "@tanstack/react-table";
import type { ReactNode } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { ColumnsMenu } from "./ColumnsMenu";
import { trackTask } from "@/lib/background-tasks";

import { downloadCsv, tableToCsv } from "./export-csv";
import type { DataTableFeatures } from "./table-features";

const iconButton =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink disabled:cursor-not-allowed disabled:opacity-40";

/** Above a table: search and filters on the left; page actions, columns and refresh on the right. */
export function DataTableToolbar<TData extends RowData>({
  search,
  onSearch,
  searchLabel,
  filters,
  actions,
  table,
  onRefresh,
  refreshing = false,
  exportName,
  globalSearch = true,
}: {
  search?: string;
  onSearch?: (value: string) => void;
  searchLabel?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  table?: ReactTable<DataTableFeatures, TData>;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** File name for Export (CSV of the visible columns; selected rows only when some are selected). */
  exportName?: string;
  /** With a `table` and no `onSearch`: a box that searches every column of the rows shown. */
  globalSearch?: boolean;
}) {
  const { translate } = useMessages();
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {!onSearch && table && globalSearch ? (
        <label className="relative w-full sm:w-72">
          <span className="sr-only">{searchLabel ?? translate("admin.searchTable")}</span>
          <AdminIcon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
          />
          <input
            type="search"
            value={String(table.store.state.globalFilter ?? "")}
            placeholder={searchLabel ?? translate("admin.searchTable")}
            className="min-h-10 w-full rounded-lg border border-admin-border bg-admin-surface pr-3 pl-9 text-caption text-admin-ink outline-none placeholder:text-admin-faint focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
            onChange={(event) => table.setGlobalFilter(event.target.value)}
          />
        </label>
      ) : null}
      {onSearch ? (
        <label className="relative w-full sm:w-72">
          <span className="sr-only">{searchLabel ?? translate("admin.search")}</span>
          <AdminIcon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
          />
          <input
            type="search"
            value={search ?? ""}
            placeholder={searchLabel ?? translate("admin.search")}
            className="min-h-10 w-full rounded-lg border border-admin-border bg-admin-surface pr-3 pl-9 text-caption text-admin-ink outline-none placeholder:text-admin-faint focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
            onChange={(event) => onSearch(event.target.value)}
          />
        </label>
      ) : null}
      {filters}
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {actions}
        {table && exportName ? (
          <button
            type="button"
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-admin-border bg-admin-surface px-3 text-caption font-medium text-admin-ink hover:bg-admin-page"
            onClick={() => {
              const rows =
                table.getSelectedRowModel().rows.length || table.getRowModel().rows.length;
              void trackTask(
                {
                  kind: "export",
                  label: translate("admin.exportRows"),
                  total: rows,
                  detail: exportName,
                },
                async () => downloadCsv(tableToCsv(table), exportName),
                {
                  done: translate("admin.toast.done", { name: translate("admin.exportRows") }),
                  failed: translate("admin.toast.failed", { name: translate("admin.exportRows") }),
                },
              );
            }}
          >
            <AdminIcon name="arrowDown" className="size-3.5" />
            {translate("admin.exportRows")}
          </button>
        ) : null}
        {table ? <ColumnsMenu table={table} /> : null}
        {onRefresh ? (
          <button
            type="button"
            aria-label={translate("admin.refresh")}
            title={translate("admin.refresh")}
            disabled={refreshing}
            className={iconButton}
            onClick={onRefresh}
          >
            <AdminIcon
              name="refresh"
              className={`size-4.5 ${refreshing ? "motion-safe:animate-spin" : ""}`}
            />
          </button>
        ) : null}
      </div>
    </div>
  );
}
