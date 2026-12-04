"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useDismissibleClose } from "@/lib/useDismissibleClose";

export type RowAction =
  | { label: string; icon: AdminIconName; href: string; danger?: boolean }
  | { label: string; icon: AdminIconName; onRun: () => void; danger?: boolean; disabled?: boolean };

/** The "⋮" menu at the end of a table row. */
export function RowActions({ label, actions }: { label: string; actions: RowAction[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleClose(open, close, root);
  const item = (danger?: boolean) =>
    `flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-caption hover:bg-admin-page disabled:cursor-not-allowed disabled:opacity-50 ${danger ? "text-admin-danger" : "text-admin-ink"}`;

  return (
    <div ref={root} className="relative flex justify-end">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink"
        onClick={() => setOpen((current) => !current)}
      >
        <AdminIcon name="more" className="size-4.5" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute top-full right-0 z-30 mt-1 flex w-56 flex-col rounded-xl border border-admin-border bg-admin-surface p-1 shadow-card"
        >
          {actions.map((action) =>
            "href" in action ? (
              <Link
                key={action.label}
                role="menuitem"
                href={action.href}
                className={item(action.danger)}
                onClick={close}
              >
                <AdminIcon name={action.icon} className="size-4 opacity-70" />
                {action.label}
              </Link>
            ) : (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                disabled={action.disabled}
                className={item(action.danger)}
                onClick={() => {
                  close();
                  action.onRun();
                }}
              >
                <AdminIcon name={action.icon} className="size-4 opacity-70" />
                {action.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}
