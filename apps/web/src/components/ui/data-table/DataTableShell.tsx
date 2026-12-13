import type { ReactNode } from "react";

import { useInTableCard } from "./TableCard";
import type { TableMinWidth } from "./types";

export function DataTableShell({
  children,
  footer,
  toolbar,
  minWidth = "min-w-205",
  bare = false,
  fetching = false,
}: {
  children: ReactNode;
  footer?: ReactNode;
  toolbar?: ReactNode;
  minWidth?: TableMinWidth;
  bare?: boolean;
  /** Dim the body while a background refetch runs (keepPreviousData). */
  fetching?: boolean;
}) {
  const inCard = useInTableCard();
  return (
    <div
      aria-busy={fetching || undefined}
      className={`flex min-h-0 flex-col ${bare || inCard ? "" : "overflow-hidden rounded-2xl bg-admin-surface shadow-soft"}`}
    >
      {toolbar ? <div className="shrink-0 px-5 py-4">{toolbar}</div> : null}
      <div
        className={`min-h-0 overflow-auto motion-safe:transition-opacity motion-safe:duration-150 ${fetching ? "opacity-60" : "opacity-100"}`}
      >
        <table className={`w-full border-collapse text-left ${minWidth}`}>{children}</table>
      </div>
      {footer ? <div className="shrink-0">{footer}</div> : null}
    </div>
  );
}
