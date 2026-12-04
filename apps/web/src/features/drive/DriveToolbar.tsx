"use client";

import type { ReactNode } from "react";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

function NavButton({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: AdminIconName;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-admin-border bg-admin-surface text-admin-quiet hover:text-admin-ink disabled:cursor-not-allowed disabled:opacity-40"
      onClick={onClick}
    >
      <AdminIcon name={icon} className="size-4" />
    </button>
  );
}

/** Back, forward, up and refresh, the folder path, and the trash switch. */
export function DriveToolbar({
  path,
  canBack,
  canForward,
  inTrash,
  refreshing,
  onBack,
  onForward,
  onPick,
  onRefresh,
  onTrash,
  onLeaveTrash,
  end,
}: {
  path: Crumb[];
  canBack: boolean;
  canForward: boolean;
  inTrash: boolean;
  refreshing: boolean;
  onBack: () => void;
  onForward: () => void;
  onPick: (next: Crumb[]) => void;
  onRefresh: () => void;
  onTrash: () => void;
  onLeaveTrash: () => void;
  end?: ReactNode;
}) {
  const { translate } = useMessages();
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-admin-border bg-admin-surface px-3 py-2">
      <NavButton
        icon="arrowLeft"
        label={translate("drive.back")}
        disabled={!canBack}
        onClick={onBack}
      />
      <NavButton
        icon="arrowRight"
        label={translate("drive.forward")}
        disabled={!canForward}
        onClick={onForward}
      />
      <NavButton
        icon="arrowUp"
        label={translate("drive.up")}
        disabled={inTrash || path.length === 0}
        onClick={() => onPick(path.slice(0, -1))}
      />
      <NavButton
        icon="refresh"
        label={translate("drive.refresh")}
        disabled={refreshing}
        onClick={onRefresh}
      />
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-admin-border" />
      {inTrash ? (
        <nav aria-label={translate("drive.folderPath")} className="min-w-0 grow">
          <ol className="flex flex-wrap items-center gap-1.5 text-caption">
            <li>
              <button
                type="button"
                className="min-h-10 cursor-pointer rounded-md px-1 text-admin-soft hover:text-admin-ink md:min-h-0"
                onClick={onLeaveTrash}
              >
                {translate("drive.home")}
              </button>
            </li>
            <li aria-hidden="true" className="text-admin-faint">
              ›
            </li>
            <li>
              <span aria-current="page" className="font-semibold">
                {translate("drive.trash")}
              </span>
            </li>
          </ol>
        </nav>
      ) : (
        <Breadcrumbs path={path} onPick={onPick} />
      )}
      {end}
      <button
        type="button"
        aria-pressed={inTrash}
        title={inTrash ? translate("drive.leaveTrash") : undefined}
        className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-caption font-semibold ${inTrash ? "border-primary bg-primary text-on-primary" : "border-admin-border bg-admin-surface text-admin-quiet hover:text-admin-ink"}`}
        onClick={onTrash}
      >
        <AdminIcon name="trash" className="size-4" />
        {translate("drive.trash")}
        {inTrash ? <AdminIcon name="close" className="size-3.5" /> : null}
      </button>
    </div>
  );
}
