"use client";

import type { ReactTable, RowData } from "@tanstack/react-table";
import { useCallback, useRef, useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useDismissibleClose } from "@/lib/useDismissibleClose";
import { useMessages } from "@/lib/locale";

import type { DataTableFeatures } from "./table-features";

/** Turn table columns on and off. */
export function ColumnsMenu<TData extends RowData>({
  table,
}: {
  table: ReactTable<DataTableFeatures, TData>;
}) {
  const { translate } = useMessages();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleClose(open, close, root);
  const columns = table.getAllLeafColumns().filter((column) => column.getCanHide());

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={translate("admin.columns")}
        title={translate("admin.columns")}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-square bg-admin-chip text-admin-quiet hover:bg-admin-border hover:text-admin-ink"
        onClick={() => setOpen((current) => !current)}
      >
        <AdminIcon name="columns" className="size-4.5" />
      </button>
      {open ? (
        <fieldset className="absolute top-full right-0 z-30 mt-1 flex w-56 flex-col rounded-xl bg-admin-surface p-1.5 shadow-menu">
          <legend className="sr-only">{translate("admin.columns")}</legend>
          {columns.map((column) => {
            const header = column.columnDef.header;
            return (
              <label
                key={column.id}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-small hover:bg-admin-subtle"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={column.getIsVisible()}
                  onChange={(event) => column.toggleVisibility(event.target.checked)}
                />
                {typeof header === "string" ? header : column.id}
              </label>
            );
          })}
        </fieldset>
      ) : null}
    </div>
  );
}
