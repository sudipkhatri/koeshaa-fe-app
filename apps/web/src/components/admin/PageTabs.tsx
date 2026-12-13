"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { AdminIcon, type AdminIconName } from "./AdminIcon";

export interface PageTab {
  id: string;
  label: string;
  icon: AdminIconName;
  /** A short line under the label, such as "On" or "3 devices". */
  hint?: string;
  /** "alert" shows the hint as a red count (e.g. unread notifications). */
  hintTone?: "alert";
  danger?: boolean;
  panel: ReactNode;
}

/** Tabs with the chosen panel: a pill row above it, or a section list in a card beside it (`vertical`). */
export function PageTabs({
  tabs,
  label,
  initial,
  value,
  onChange,
  orientation = "horizontal",
}: {
  tabs: PageTab[];
  label: string;
  /** Controlled tab id; pair with onChange when something outside the tabs switches them. */
  value?: string;
  onChange?: (id: string) => void;
  /** The tab shown first (defaults to the first one). */
  initial?: string;
  orientation?: "horizontal" | "vertical";
}) {
  const vertical = orientation === "vertical";
  const base = useId();
  const [own, setOwn] = useState(initial ?? tabs[0]?.id ?? "");
  const current = value ?? own;
  const setCurrent = (id: string) => {
    setOwn(id);
    onChange?.(id);
  };
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = tabs.find((tab) => tab.id === current) ?? tabs[0];

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const forward = vertical ? ["ArrowDown", "ArrowRight"] : ["ArrowRight"];
    const back = vertical ? ["ArrowUp", "ArrowLeft"] : ["ArrowLeft"];
    const step = forward.includes(event.key) ? 1 : back.includes(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    setCurrent(tabs[next]?.id ?? current);
    refs.current[next]?.focus();
  }

  return (
    <div
      className={
        vertical ? "flex flex-col gap-6 lg:flex-row lg:items-start" : "flex flex-col gap-5"
      }
    >
      <div
        role="tablist"
        aria-label={label}
        aria-orientation={vertical ? "vertical" : "horizontal"}
        className={
          vertical
            ? "flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-2xl bg-admin-surface p-2.5 shadow-soft lg:w-64 lg:flex-col"
            : "flex max-w-full gap-6 overflow-x-auto border-b border-admin-rule"
        }
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active?.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap transition-colors ${vertical && tab.danger ? "lg:mt-1.5 lg:border-t lg:border-admin-rule lg:pt-1.5" : ""} ${vertical ? `min-h-11 rounded-square px-3.5 text-small ${selected ? "bg-admin-brand-soft font-semibold" : "font-medium hover:bg-admin-subtle"}` : `-mb-px min-h-11 border-b-2 px-0.5 text-small font-semibold ${selected ? "border-primary" : "border-transparent"}`} ${tab.danger ? "text-admin-bad-ink" : selected ? (vertical ? "text-admin-on-tint" : "text-admin-ink") : "text-admin-quiet hover:text-admin-ink"}`}
              onClick={() => setCurrent(tab.id)}
              onKeyDown={(event) => onKey(event, index)}
            >
              {vertical ? null : (
                <AdminIcon
                  name={tab.icon}
                  className={`size-4 ${tab.danger ? "" : selected ? "text-primary" : "text-admin-faint"}`}
                />
              )}
              {tab.label}
              {tab.hint ? (
                <span
                  className={`ml-auto rounded-full px-2 text-tag font-semibold ${tab.hintTone === "alert" ? "bg-danger-tint text-on-danger-tint" : "bg-admin-chip text-admin-soft"}`}
                >
                  {tab.hint}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {active ? (
        <div
          role="tabpanel"
          id={`${base}-panel-${active.id}`}
          aria-labelledby={`${base}-tab-${active.id}`}
          className="min-w-0 grow"
        >
          {active.panel}
        </div>
      ) : null}
    </div>
  );
}
