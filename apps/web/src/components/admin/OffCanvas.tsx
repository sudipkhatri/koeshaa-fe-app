"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import { AdminButton } from "./AdminButton";
import { AdminIcon } from "./AdminIcon";

const MIN_WIDTH = 480;
const DEFAULT_WIDTH = 532;
const STEP = 48;

function maxWidth(): number {
  return typeof window === "undefined" ? 1600 : window.innerWidth - 24;
}

/**
 * A panel from the right. A rail on its left edge holds the close button and a handle that
 * resizes it (drag, arrow keys, or Enter for full width). Cancel and Save float at the bottom;
 * Save submits the form named by `formId`, or calls `onSave`. Escape closes it.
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
  defaultWidth = DEFAULT_WIDTH,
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
  /** Hides Cancel/Save; the note still shows. */
  readOnly?: boolean;
  /** Starting width in pixels (clamped to the screen). */
  defaultWidth?: number;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => Math.max(MIN_WIDTH, Math.min(maxWidth(), defaultWidth)));
  const clamp = useCallback(
    (value: number) => Math.max(MIN_WIDTH, Math.min(maxWidth(), value)),
    [],
  );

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

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const move = (moveEvent: PointerEvent) =>
      setWidth(clamp(window.innerWidth - moveEvent.clientX));
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  }

  function onHandleKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") setWidth((current) => clamp(current + STEP));
    else if (event.key === "ArrowRight") setWidth((current) => clamp(current - STEP));
    else if (event.key === "Enter" || event.key === " ")
      setWidth((current) => (current >= maxWidth() ? defaultWidth : maxWidth()));
    else return;
    event.preventDefault();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-overlay motion-safe:animate-scrim-in"
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ width }}
        className="relative flex h-full max-w-full overflow-hidden bg-admin-surface text-admin-ink shadow-panel outline-none motion-safe:animate-panel-in sm:my-3 sm:mr-3 sm:h-auto sm:rounded-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex w-13 shrink-0 flex-col items-center gap-2 border-r border-admin-rule bg-admin-subtle py-4">
          <button
            type="button"
            aria-label={translate("admin.closePanel")}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-admin-surface text-admin-quiet shadow-soft hover:bg-admin-border hover:text-admin-ink"
            onClick={onClose}
          >
            <AdminIcon name="close" className="size-4" />
          </button>
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={translate("admin.resizePanel")}
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={maxWidth()}
            aria-valuenow={width}
            className="hidden h-10 w-6 cursor-col-resize touch-none items-center justify-center rounded-md text-admin-faint hover:bg-admin-page hover:text-admin-ink focus-visible:outline-2 focus-visible:outline-primary sm:flex"
            onPointerDown={startDrag}
            onKeyDown={onHandleKey}
            onDoubleClick={() =>
              setWidth((current) => (current >= maxWidth() ? defaultWidth : maxWidth()))
            }
          >
            <AdminIcon name="grip" className="size-4" />
          </div>
        </div>
        <div className="flex min-w-0 grow flex-col">
          <header className="flex flex-wrap items-center gap-2.5 px-6 pt-5.5 pb-2">
            <h2 id={titleId} className="truncate text-heading font-bold">
              {title}
            </h2>
            {subtitle}
          </header>
          <div className="flex min-h-0 grow flex-col gap-5 overflow-y-auto px-6 pt-2 pb-6">
            {children}
          </div>
          {readOnly ? null : (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-admin-rule bg-admin-surface px-6 py-4">
              {footerNote ? (
                <div className="mr-auto text-caption text-admin-soft">{footerNote}</div>
              ) : null}
              <div className="flex gap-2">
                <AdminButton tone="quiet" onClick={onClose}>
                  <AdminIcon name="close" className="size-4" />
                  {translate("admin.cancel")}
                </AdminButton>
                <AdminButton
                  type={formId ? "submit" : "button"}
                  form={formId}
                  pending={pending}
                  disabled={saveDisabled}
                  onClick={formId ? undefined : onSave}
                >
                  <AdminIcon name="check" className="size-4" />
                  {saveLabel}
                </AdminButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A dashed card inside an `OffCanvas`: title, one-line description, then its fields. */
export function OffCanvasSection({
  title,
  description,
  action,
  className = "",
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-4 rounded-2xl bg-admin-subtle p-5 ${className}`}
    >
      <div className="col-span-full flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={headingId} className="text-body font-semibold">
            {title}
          </h3>
          {description ? <p className="text-caption text-admin-soft">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
