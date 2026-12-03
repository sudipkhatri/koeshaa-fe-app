"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import { AdminButton } from "./AdminButton";
import { AdminIcon } from "./AdminIcon";

/**
 * A panel that slides in from the right: title area, close and expand buttons, scrolling body,
 * and a footer with Cancel and Save that stays in view. Save submits the form named by `formId`,
 * or calls `onSave`. Escape closes it.
 */
export function OffCanvas({
  title,
  subtitle,
  onClose,
  formId,
  onSave,
  saveLabel,
  pending = false,
  saveDisabled = false,
  footerNote,
  readOnly = false,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  formId?: string;
  onSave?: () => void;
  saveLabel: string;
  pending?: boolean;
  saveDisabled?: boolean;
  footerNote?: ReactNode;
  readOnly?: boolean;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-overlay" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex h-full w-full flex-col bg-admin-page text-admin-ink shadow-card outline-none transition-all duration-200 ${expanded ? "max-w-6xl" : "max-w-xl"}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start gap-3 border-b border-admin-border bg-admin-surface px-6 py-4">
          <div className="flex min-w-0 grow flex-col gap-1">
            <h2 id={titleId} className="truncate text-lg font-semibold">
              {title}
            </h2>
            {subtitle ? <div className="flex flex-wrap items-center gap-2">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            aria-label={translate(expanded ? "admin.shrinkPanel" : "admin.expandPanel")}
            aria-pressed={expanded}
            className="hidden size-10 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink sm:inline-flex"
            onClick={() => setExpanded((open) => !open)}
          >
            <AdminIcon name={expanded ? "minimize" : "maximize"} className="size-4.5" />
          </button>
          <button
            type="button"
            aria-label={translate("admin.closePanel")}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink"
            onClick={onClose}
          >
            <AdminIcon name="close" className="size-5" />
          </button>
        </header>
        <div className="flex min-h-0 grow flex-col gap-5 overflow-y-auto px-6 py-5">{children}</div>
        {readOnly ? null : (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-border bg-admin-surface px-6 py-3.5 shadow-card">
            <div className="min-w-0 text-caption text-admin-soft">{footerNote}</div>
            <div className="flex gap-2.5">
              <AdminButton tone="quiet" onClick={onClose}>
                {translate("admin.cancel")}
              </AdminButton>
              <AdminButton
                type={formId ? "submit" : "button"}
                form={formId}
                pending={pending}
                disabled={saveDisabled}
                onClick={formId ? undefined : onSave}
              >
                {saveLabel}
              </AdminButton>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
