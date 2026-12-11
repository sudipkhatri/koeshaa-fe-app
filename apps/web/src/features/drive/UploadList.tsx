"use client";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import type { ConflictChoice } from "./upload";
import type { UploadItem } from "./useUploads";

const look: Record<UploadItem["state"], [AdminIconName, string]> = {
  uploading: ["upload", "bg-sky-tint text-on-sky-tint"],
  done: ["check", "bg-success-tint text-on-success-tint"],
  failed: ["alert", "bg-danger-tint text-on-danger-tint"],
  conflict: ["alert", "bg-reward-tint text-on-reward-tint"],
};

/** One row per upload: status icon, name, progress or result, and a way to act or dismiss. */
export function UploadList({
  items,
  empty,
  onResolve,
  onRetry,
  onDismiss,
}: {
  items: UploadItem[];
  empty: string;
  onResolve: (item: UploadItem, choice: ConflictChoice | null) => void;
  onRetry: (item: UploadItem) => void;
  onDismiss: (id: string) => void;
}) {
  const { locale, translate } = useMessages();
  if (items.length === 0) {
    return <p className="py-8 text-center text-caption text-admin-faint">{empty}</p>;
  }

  return (
    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
      {items.map((item) => {
        const name = item.file.name;
        const percent = item.file.size > 0 ? Math.round((item.sent / item.file.size) * 100) : 0;
        const [icon, tone] = look[item.state];
        return (
          <li
            key={item.id}
            className="flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-admin-subtle"
          >
            <span
              className={`mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}
            >
              <AdminIcon name={icon} className="size-4" />
            </span>
            <div className="min-w-0 grow">
              <p className="truncate text-caption font-semibold text-admin-ink" title={name}>
                {name}
              </p>
              {item.state === "uploading" ? (
                <>
                  <p className="text-micro text-on-sky-tint">
                    {translate("drive.uploadingPercent", { percent })}
                  </p>
                  <div
                    role="progressbar"
                    aria-label={name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="mt-1 h-1 overflow-hidden rounded-full bg-admin-rule"
                  >
                    <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                </>
              ) : null}
              {item.state === "done" ? (
                <p className="text-micro font-medium text-on-success-tint">
                  {translate("drive.uploadComplete")}
                </p>
              ) : null}
              {item.state === "failed" ? (
                <div role="alert" className="flex flex-col gap-1.5">
                  <p className="text-micro text-admin-danger">
                    {errorMessage(item.error, translate, (seconds) =>
                      formatRetryTime(seconds, locale),
                    )}
                  </p>
                  <div>
                    <AdminButton size="sm" tone="quiet" onClick={() => onRetry(item)}>
                      {translate("ui.retry")}
                    </AdminButton>
                  </div>
                </div>
              ) : null}
              {item.state === "conflict" ? (
                <div role="alert" className="flex flex-col gap-1.5">
                  <p className="text-micro text-on-reward-tint">
                    {translate("drive.conflict", { name })}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <AdminButton size="sm" onClick={() => onResolve(item, "replace")}>
                      {translate("drive.replace")}
                    </AdminButton>
                    <AdminButton
                      size="sm"
                      tone="quiet"
                      onClick={() => onResolve(item, "keep_both")}
                    >
                      {translate("drive.keepBoth")}
                    </AdminButton>
                    <AdminButton size="sm" tone="quiet" onClick={() => onResolve(item, null)}>
                      {translate("drive.skip")}
                    </AdminButton>
                  </div>
                </div>
              ) : null}
            </div>
            {item.state === "uploading" || item.state === "conflict" ? null : (
              <button
                type="button"
                aria-label={translate("drive.dismissNamed", { name })}
                title={translate(item.state === "done" ? "drive.uploadComplete" : "drive.dismiss")}
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-admin-border text-admin-faint hover:bg-admin-subtle hover:text-admin-ink"
                onClick={() => onDismiss(item.id)}
              >
                <AdminIcon name="close" className="size-3.5" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
