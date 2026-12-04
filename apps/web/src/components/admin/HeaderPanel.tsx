"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";

import { useDismissibleClose } from "@/lib/useDismissibleClose";

import { AdminIcon, type AdminIconName } from "./AdminIcon";

/** A top-bar icon button with a count badge that opens a panel: title, count, action, then content. */
export function HeaderPanel({
  icon,
  label,
  badge,
  badgeTone = "primary",
  title,
  count,
  action,
  children,
}: {
  icon: AdminIconName;
  label: string;
  badge?: number;
  badgeTone?: "primary" | "danger";
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleClose(open, close, root);
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        className="relative inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-admin-quiet hover:bg-admin-page hover:text-admin-ink"
        onClick={() => setOpen((current) => !current)}
      >
        <AdminIcon name={icon} className="size-5" />
        {badge ? (
          <span
            className={`absolute -top-0.5 -right-0.5 inline-flex min-w-4.5 items-center justify-center rounded-full px-1 text-tag font-semibold tabular-nums ${badgeTone === "danger" ? "bg-danger-fill text-on-danger-fill" : "bg-primary text-on-primary"}`}
          >
            {badge > 99 ? "99+" : badge}
          </span>
        ) : null}
      </button>
      {open ? (
        <section
          aria-label={title}
          className="absolute top-full right-0 z-40 mt-2 flex max-h-160 w-80 sm:w-96 flex-col overflow-hidden rounded-2xl border border-admin-border bg-admin-surface shadow-card"
        >
          <header className="flex items-center gap-2 border-b border-admin-rule px-4 py-3">
            <h2 className="text-body font-semibold">{title}</h2>
            {count !== undefined ? (
              <span className="text-caption text-admin-faint tabular-nums">{count}</span>
            ) : null}
            <div className="ml-auto">{action}</div>
          </header>
          <div className="flex min-h-0 grow flex-col overflow-y-auto">{children}</div>
        </section>
      ) : null}
    </div>
  );
}

/** Pill tabs used inside a header panel. */
export function PanelTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div role="group" className="flex flex-wrap gap-1.5 px-4 pt-3 pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={value === tab.id}
          className={`min-h-8 cursor-pointer rounded-full border px-3 text-caption font-medium ${value === tab.id ? "border-primary bg-primary-tint text-on-primary-tint" : "border-admin-border text-admin-soft hover:text-admin-ink"}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
