"use client";

import { useMessages } from "@/lib/locale";

import { useDrive } from "./api";
import { formatBytes } from "./format";

export function DriveQuota() {
  const { locale, translate } = useMessages();
  const drive = useDrive();
  if (!drive.data) return null;
  const { used_bytes: used, quota_bytes: quota } = drive.data;
  const percent = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-admin-border bg-admin-surface px-6 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">
          {translate("drive.used", {
            used: formatBytes(used, locale),
            total: formatBytes(quota, locale),
          })}
        </p>
        <p className="text-caption text-admin-soft">
          {translate("drive.left", { left: formatBytes(Math.max(0, quota - used), locale) })}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={translate("drive.storage")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-admin-rule"
      >
        <div
          className={`h-full rounded-full ${percent >= 90 ? "bg-danger-fill" : "bg-primary"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </section>
  );
}
