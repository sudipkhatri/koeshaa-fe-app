"use client";

import {
  flexRender,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
} from "@tanstack/react-table";
import { createContext, useContext, type ReactNode } from "react";

import { ColumnFilter } from "./ColumnFilter";
import { DataTableShell } from "./DataTableShell";
import { SortIcon } from "./SortIcon";
import type { DataTableFeatures } from "./table-features";
import type { TableMinWidth } from "./types";

const headClass =
  "border-b border-admin-rule bg-admin-subtle text-micro font-semibold whitespace-nowrap text-admin-soft";

const Roomy = createContext(false);

function usePad(): string {
  return useContext(Roomy) ? "px-5" : "px-3.5";
}

function HeaderCell<TData extends RowData>({
  header,
}: {
  header: Header<DataTableFeatures, TData, unknown>;
}) {
  const pad = usePad();
  const canSort = header.column.getCanSort();
  const sorted = header.column.getIsSorted();
  const sort =
    sorted === "asc"
      ? "ascending"
      : sorted === "desc"
        ? "descending"
        : canSort
          ? "none"
          : undefined;
  const align = header.column.columnDef.meta?.align === "right" ? "text-right" : "text-left";
  const active = sort === "ascending" || sort === "descending";
  const label = (
    <span className={`inline-flex items-center gap-1.5 ${active ? "text-admin-on-tint" : ""}`}>
      {flexRender(header.column.columnDef.header, header.getContext())}
      {canSort && sort ? <SortIcon sort={sort} /> : null}
    </span>
  );

  const canFilter =
    header.column.getCanFilter() &&
    header.column.columnDef.meta?.filter !== false &&
    !header.isPlaceholder;
  const title =
    typeof header.column.columnDef.header === "string"
      ? header.column.columnDef.header
      : header.column.id;

  return (
    <th
      scope="col"
      aria-sort={sort}
      className={`${headClass} ${canSort ? "p-0" : `${pad} py-2`} ${align}`}
    >
      <div className={`flex items-center ${canFilter ? "pr-1.5" : ""}`}>
        {canSort ? (
          <button
            type="button"
            onClick={header.column.getToggleSortingHandler()}
            className={`flex min-h-11 grow cursor-pointer items-center gap-1.5 ${pad} py-2 hover:text-admin-ink motion-safe:transition-colors motion-safe:duration-150 md:min-h-0 ${
              align === "text-right" ? "justify-end" : "justify-start"
            }`}
          >
            {label}
          </button>
        ) : (
          <span className={canSort ? "" : "grow"}>{label}</span>
        )}
        {canFilter ? <ColumnFilter column={header.column} label={title} /> : null}
      </div>
    </th>
  );
}

function BodyCell({
  children,
  align,
  muted,
}: {
  children: ReactNode;
  align?: "left" | "right";
  muted?: boolean;
}) {
  const pad = usePad();
  return (
    <td
      className={`${pad} py-3 whitespace-nowrap ${align === "right" ? "text-right tabular-nums" : ""} ${muted ? "text-admin-soft" : ""}`}
    >
      {children}
    </td>
  );
}

export function DataTable<TData extends RowData>({
  table,
  footer,
  toolbar,
  minWidth,
  bare,
  roomy = false,
  fetching,
  emptyRow,
  rowClassName,
  pageWindow,
}: {
  table: ReactTable<DataTableFeatures, TData>;
  footer?: ReactNode;
  /** Rendered inside the card, above the table. */
  toolbar?: ReactNode;
  minWidth?: TableMinWidth;
  bare?: boolean;
  /** Wider horizontal cell padding (nested panels inside bordered sections). */
  roomy?: boolean;
  fetching?: boolean;
  emptyRow?: ReactNode;
  /** Extra classes on each body row (e.g. highlight current / pinned). */
  rowClassName?: (row: Row<DataTableFeatures, TData>) => string | undefined;
  /** After client sort, show only this slice (full list already in `table` data). */
  pageWindow?: { offset: number; size: number };
}) {
  const sorted = table.getRowModel().rows;
  const rows = pageWindow
    ? sorted.slice(pageWindow.offset, pageWindow.offset + pageWindow.size)
    : sorted;

  return (
    <Roomy.Provider value={roomy}>
      <DataTableShell
        toolbar={toolbar}
        footer={footer}
        minWidth={minWidth}
        bare={bare}
        fetching={fetching}
      >
        <thead className="sticky top-0 z-10">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <HeaderCell key={header.id} header={header} />
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.length === 0 && emptyRow
            ? emptyRow
            : rows.map((row) => (
                <DataTableRow key={row.id} row={row} className={rowClassName?.(row)} />
              ))}
        </tbody>
      </DataTableShell>
    </Roomy.Provider>
  );
}

function DataTableRow<TData extends RowData>({
  row,
  className,
}: {
  row: Row<DataTableFeatures, TData>;
  className?: string;
}) {
  return (
    <tr
      data-selected={row.getIsSelected() || undefined}
      className={`border-b border-admin-rule last:border-b-0 hover:bg-admin-subtle data-selected:bg-primary-tint ${className ?? ""}`.trim()}
    >
      {row.getVisibleCells().map((cell) => {
        const align = cell.column.columnDef.meta?.align;
        const muted = cell.column.columnDef.meta?.muted;
        return (
          <BodyCell key={cell.id} align={align} muted={muted}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </BodyCell>
        );
      })}
    </tr>
  );
}
