"use client";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

export type Layout = "grid" | "list";

/** Grid / list switch shared by every Drive view (folders and Trash). */
export function LayoutSwitch({
  layout,
  onLayout,
}: {
  layout: Layout;
  onLayout: (next: Layout) => void;
}) {
  const { translate } = useMessages();
  return (
    <div
      role="group"
      className="inline-flex rounded-square border border-admin-border bg-admin-surface p-0.75"
    >
      {(["grid", "list"] as const).map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={layout === item}
          aria-label={translate(item === "grid" ? "drive.gridView" : "drive.listView")}
          className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-md ${layout === item ? "bg-admin-chip text-admin-ink" : "text-admin-soft hover:text-admin-ink"}`}
          onClick={() => onLayout(item)}
        >
          <AdminIcon name={item} className="size-4" />
        </button>
      ))}
    </div>
  );
}
