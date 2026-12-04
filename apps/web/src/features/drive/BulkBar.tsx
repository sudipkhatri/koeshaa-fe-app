"use client";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

function BarButton({
  icon,
  label,
  danger,
  disabled,
  onClick,
}: {
  icon: AdminIconName;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-caption font-semibold hover:bg-admin-page disabled:cursor-not-allowed disabled:opacity-40 ${danger ? "text-admin-danger" : "text-admin-ink"}`}
      onClick={onClick}
    >
      <AdminIcon name={icon} className="size-4" />
      {label}
    </button>
  );
}

/** Floating bar for the current selection: count, Delete, Move to, Download, clear. */
export function BulkBar({
  count,
  canDownload,
  onDelete,
  onMove,
  onDownload,
  onClear,
}: {
  count: number;
  canDownload: boolean;
  onDelete: () => void;
  onMove: () => void;
  onDownload: () => void;
  onClear: () => void;
}) {
  const { translate } = useMessages();
  return (
    <div
      role="toolbar"
      aria-label={translate("drive.selection")}
      className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-admin-border bg-admin-surface p-1.5 shadow-card"
    >
      <p className="inline-flex items-center gap-1.5 px-2.5 text-caption">
        <AdminIcon name="check" className="size-4 text-primary" />
        <span className="font-semibold tabular-nums">
          {translate("drive.selectedCount", { count })}
        </span>
      </p>
      <span aria-hidden="true" className="h-6 w-px bg-admin-border" />
      <BarButton icon="trash" label={translate("drive.delete")} danger onClick={onDelete} />
      <BarButton icon="arrowRight" label={translate("drive.moveTo")} onClick={onMove} />
      <BarButton
        icon="arrowDown"
        label={translate("drive.download")}
        disabled={!canDownload}
        onClick={onDownload}
      />
      <span aria-hidden="true" className="h-6 w-px bg-admin-border" />
      <button
        type="button"
        aria-label={translate("drive.clearSelection")}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-page hover:text-admin-ink"
        onClick={onClear}
      >
        <AdminIcon name="close" className="size-4" />
      </button>
    </div>
  );
}
