"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { AdminIcon } from "./AdminIcon";

/** A centred modal dialog for confirmations. Escape closes it; forms use `OffCanvas`. */
export function Modal({
  title,
  closeLabel,
  onClose,
  children,
  wide = false,
  icon,
}: {
  /** Wide dialogs (for example a list beside a detail pane) lay out their own body with no padding. */
  wide?: boolean;
  icon?: ReactNode;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>(
      "input, textarea, select, button:not([data-close])",
    );
    (first ?? panel.current)?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    }
    // Capture phase, so Escape closes only this dialog and not a panel underneath it.
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex bg-overlay p-0 sm:p-4" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`m-auto flex w-full flex-col overflow-y-auto bg-admin-surface text-admin-ink rounded-panel shadow-panel ${wide ? "max-w-3xl" : "max-w-md gap-5 p-6"}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className={`flex items-start justify-between gap-4 ${wide ? "border-b border-admin-rule px-5 py-4" : ""}`}
        >
          <h2
            id={titleId}
            className={`flex items-center gap-2.5 font-bold ${wide ? "text-section" : "text-heading"}`}
          >
            {icon}
            {title}
          </h2>
          <button
            type="button"
            data-close
            aria-label={closeLabel}
            className="-m-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-admin-soft hover:bg-admin-chip"
            onClick={onClose}
          >
            <AdminIcon name="close" className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
