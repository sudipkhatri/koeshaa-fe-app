import type { ReactTable, RowData } from "@tanstack/react-table";

import type { DataTableFeatures } from "./table-features";

function cell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The visible columns and rows (selected rows only, when some are selected) as CSV text. */
export function tableToCsv<TData extends RowData>(
  table: ReactTable<DataTableFeatures, TData>,
): string {
  const columns = table
    .getVisibleLeafColumns()
    .filter((column) => column.id !== "select" && column.id !== "actions");
  const selected = table.getSelectedRowModel().rows;
  const rows = selected.length > 0 ? selected : table.getRowModel().rows;
  const header = columns.map((column) =>
    cell(typeof column.columnDef.header === "string" ? column.columnDef.header : column.id),
  );
  const body = rows.map((row) => columns.map((column) => cell(row.getValue(column.id))).join(","));
  return [header.join(","), ...body].join("\n");
}

/** Hands the CSV to the browser as a file download. */
export function downloadCsv(csv: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
