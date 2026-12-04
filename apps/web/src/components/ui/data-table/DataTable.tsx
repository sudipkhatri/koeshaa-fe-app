"use client";

import {
  flexRender,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
} from "@tanstack/react-table";
import { createContext, useContext, type ReactNode } from "react";

import { DataTableShell } from "./DataTableShell";
import { SortIcon } from "./SortIcon";
import type { DataTableFeatures } from "./table-features";
import type { TableMinWidth } from "./types";

const headClass =
  "border-r border-b border-admin-border text-caption font-medium whitespace-nowrap text-admin-soft last:border-r-0";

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

  return (
    <th
      scope="col"
      aria-sort={sort}
      className={`${headClass} ${canSort ? "p-0" : `${pad} py-2`} ${align}`}
    >
      {canSort ? (
        <button
          type="button"
          onClick={header.column.getToggleSortingHandler()}
          className={`flex min-h-11 w-full cursor-pointer items-center gap-1.5 ${pad} py-2 hover:text-admin-ink motion-safe:transition-colors motion-safe:duration-150 md:min-h-0 ${
            align === "text-right" ? "justify-end" : "justify-start"
          }`}
        >
          {label}
        </button>
      ) : (
        label
      )}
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
      className={`border-r border-admin-rule ${pad} py-2 whitespace-nowrap last:border-r-0 ${align === "right" ? "text-right tabular-nums" : ""} ${muted ? "text-admin-soft" : ""}`}
    >
      {children}
    </td>
  );
}

export function DataTable<TData extends RowData>({
  table,
  footer,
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
      <DataTableShell footer={footer} minWidth={minWidth} bare={bare} fetching={fetching}>
        <thead className="bg-admin-subtle">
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
