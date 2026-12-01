import type { ReactNode } from "react";

import type { TableMinWidth } from "./types";

export function DataTableShell({
  children,
  footer,
  minWidth = "min-w-205",
  bare = false,
  fetching = false,
}: {
  children: ReactNode;
  footer?: ReactNode;
  minWidth?: TableMinWidth;
  bare?: boolean;
  /** Dim the body while a background refetch runs (keepPreviousData). */
  fetching?: boolean;
}) {
  return (
    <div
      aria-busy={fetching || undefined}
      className={
        bare ? "" : "overflow-hidden rounded-xl border border-admin-border bg-admin-surface"
      }
    >
      <div
        className={`overflow-x-auto motion-safe:transition-opacity motion-safe:duration-150 ${fetching ? "opacity-60" : "opacity-100"}`}
      >
        <table className={`w-full border-collapse text-left ${minWidth}`}>{children}</table>
      </div>
      {footer}
    </div>
  );
}
