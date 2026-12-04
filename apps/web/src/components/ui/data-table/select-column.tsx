"use client";

import type { ColumnDef, RowData } from "@tanstack/react-table";

import type { DataTableFeatures } from "./table-features";

/** A leading checkbox column; the header box selects every row shown. */
export function selectColumn<TData extends RowData>(labels: {
  all: string;
  row?: (row: TData) => string;
  /** Used when `row` is not given. */
  one?: string;
}): ColumnDef<DataTableFeatures, TData, unknown> {
  return {
    id: "select",
    enableHiding: false,
    enableSorting: false,
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label={labels.all}
        className="size-4 cursor-pointer accent-primary"
        checked={table.getIsAllRowsSelected()}
        ref={(box) => {
          if (box) box.indeterminate = table.getIsSomeRowsSelected();
        }}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        aria-label={labels.row?.(row.original) ?? labels.one ?? labels.all}
        className="size-4 cursor-pointer accent-primary"
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  };
}
