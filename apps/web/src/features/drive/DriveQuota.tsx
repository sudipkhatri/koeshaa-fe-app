"use client";

import { useMessages } from "@/lib/locale";

import { useDrive } from "./api";
import { formatBytes } from "./format";

/** Storage used, for the page footer. */
export function DriveQuota() {
  const { locale, translate } = useMessages();
  const drive = useDrive();
  if (!drive.data) return null;
  const { used_bytes: used, quota_bytes: quota } = drive.data;
  const percent = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;

  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 sm:w-96">
      <p className="text-caption font-semibold whitespace-nowrap">
        {translate("drive.used", {
          used: formatBytes(used, locale),
          total: formatBytes(quota, locale),
        })}
      </p>
      <div
        role="progressbar"
        aria-label={translate("drive.storage")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 min-w-20 grow overflow-hidden rounded-full bg-admin-rule"
      >
        <div
          className={`h-full rounded-full ${percent >= 90 ? "bg-danger-fill" : "bg-primary"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-micro text-admin-soft whitespace-nowrap">
        {translate("drive.left", { left: formatBytes(Math.max(0, quota - used), locale) })}
      </p>
    </div>
  );
}
