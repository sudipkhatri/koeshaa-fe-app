"use client";

import type { Column, RowData } from "@tanstack/react-table";
import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { useDismissibleClose } from "@/lib/useDismissibleClose";
import { useMessages } from "@/lib/locale";

import {
  FILTER_OPERATORS,
  type ColumnFilterValue,
  type DataTableFeatures,
  type FilterOperator,
} from "./table-features";

const NEEDS_NO_TEXT: readonly FilterOperator[] = ["blank", "notBlank"];
const field =
  "min-h-9 w-full rounded-lg border border-admin-border bg-admin-surface px-2.5 text-caption text-admin-ink outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15";

/** A column's AG Grid-style filter: fixed options as a checklist, otherwise an operator and text. */
export function ColumnFilter<TData extends RowData>({
  column,
  label,
}: {
  column: Column<DataTableFeatures, TData, unknown>;
  label: string;
}) {
  const { translate } = useMessages();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleClose(open, close, root);
  const placement = useAnchoredMenu(open, trigger, 200);
  const current = column.getFilterValue() as ColumnFilterValue | undefined;
  const meta = column.columnDef.meta?.filter;
  const options = meta ? meta.options : null;
  const chosen = current && "values" in current ? current.values : [];
  const [operator, setOperator] = useState<FilterOperator>(
    current && "operator" in current ? current.operator : "contains",
  );
  const text = current && "text" in current ? current.text : "";
  const active = current !== undefined;

  function apply(next: Partial<ColumnFilterValue>) {
    const value = { operator, text, ...next };
    column.setFilterValue(value);
  }

  return (
    <div ref={root} className="inline-flex">
      <button
        ref={trigger}
        type="button"
        aria-label={translate("admin.filterColumn", { name: label })}
        aria-expanded={open}
        aria-pressed={active}
        className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded ${active ? "bg-primary-tint text-on-primary-tint" : "text-admin-faint hover:bg-admin-subtle hover:text-admin-ink"}`}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((now) => !now);
        }}
      >
        <AdminIcon name="filter" className="size-3.5" />
      </button>
      {open
        ? createPortal(
            <div
              role="dialog"
              aria-label={translate("admin.filterColumn", { name: label })}
              style={placement}
              onMouseDown={(event) => event.stopPropagation()}
              className="z-50 flex w-60 flex-col gap-2 rounded-xl bg-admin-surface p-3 text-caption font-normal text-admin-ink normal-case shadow-menu"
            >
              <p className="font-semibold">{label}</p>
              {options ? (
                <ul className="flex max-h-52 flex-col overflow-y-auto">
                  {options.map((option) => (
                    <li key={option.value}>
                      <label className="flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-1.5 hover:bg-admin-subtle">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={chosen.includes(option.value)}
                          onChange={(event) =>
                            column.setFilterValue({
                              values: event.target.checked
                                ? [...chosen, option.value]
                                : chosen.filter((item) => item !== option.value),
                            })
                          }
                        />
                        {option.label}
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <label>
                    <span className="sr-only">{translate("admin.filterOperator")}</span>
                    <select
                      value={operator}
                      className={`${field} cursor-pointer`}
                      onChange={(event) => {
                        const next = event.target.value as FilterOperator;
                        setOperator(next);
                        apply({ operator: next });
                      }}
                    >
                      {FILTER_OPERATORS.map((item) => (
                        <option key={item} value={item}>
                          {translate(`admin.filterOp.${item}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {NEEDS_NO_TEXT.includes(operator) ? null : (
                    <label>
                      <span className="sr-only">{translate("admin.filterValue")}</span>
                      <input
                        type="search"
                        autoFocus
                        value={text}
                        placeholder={translate("admin.filterValue")}
                        className={field}
                        onChange={(event) => apply({ text: event.target.value })}
                      />
                    </label>
                  )}
                </>
              )}
              {active ? (
                <button
                  type="button"
                  className="cursor-pointer self-start text-micro font-semibold text-primary hover:underline"
                  onClick={() => column.setFilterValue(undefined)}
                >
                  {translate("admin.clearFilter")}
                </button>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
