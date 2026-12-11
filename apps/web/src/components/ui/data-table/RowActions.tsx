"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { useDismissibleClose } from "@/lib/useDismissibleClose";

export type RowAction =
  | { label: string; icon: AdminIconName; href: string; danger?: boolean }
  | { label: string; icon: AdminIconName; onRun: () => void; danger?: boolean; disabled?: boolean };

/** The "⋮" menu at the end of a table row. */
export function RowActions({ label, actions }: { label: string; actions: RowAction[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleClose(open, close, root);
  const placement = useAnchoredMenu(open, trigger);
  const item = (danger?: boolean) =>
    `flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-small hover:bg-admin-subtle disabled:cursor-not-allowed disabled:opacity-50 ${danger ? "text-admin-bad-ink" : "text-admin-ink"}`;

  return (
    <div ref={root} className="relative flex justify-end">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-square text-admin-soft hover:bg-admin-chip hover:text-admin-ink"
        onClick={() => setOpen((current) => !current)}
      >
        <AdminIcon name="more" className="size-4.5" />
      </button>
      {open
        ? createPortal(
            <div
              role="menu"
              onMouseDown={(event) => event.stopPropagation()}
              aria-label={label}
              style={placement}
              className="z-50 flex w-56 flex-col rounded-xl bg-admin-surface p-1 shadow-menu"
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
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
