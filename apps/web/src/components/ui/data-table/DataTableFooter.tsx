import type { ReactNode } from "react";

/** Footer for a table that loads all its rows at once: a count, then tools such as Export. */
export function DataTableFooter({ count, children }: { count: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule px-3.5 py-2.5">
      <p className="text-caption text-admin-soft tabular-nums">{count}</p>
      {children}
    </div>
  );
}
