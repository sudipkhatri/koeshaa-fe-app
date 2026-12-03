"use client";

import { AdminButton } from "@/components/admin/AdminButton";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import type { ConflictChoice } from "./upload";
import type { UploadItem } from "./useUploads";

export function UploadsPanel({
  items,
  onResolve,
  onRetry,
  onDismiss,
}: {
  items: UploadItem[];
  onResolve: (item: UploadItem, choice: ConflictChoice | null) => void;
  onRetry: (item: UploadItem) => void;
  onDismiss: (id: string) => void;
}) {
  const { locale, translate } = useMessages();
  if (items.length === 0) return null;

  return (
    <section
      aria-label={translate("drive.uploads")}
      className="flex flex-col gap-2.5 rounded-xl border border-admin-border bg-admin-surface px-6 py-4"
    >
      <h2 className="font-semibold">{translate("drive.uploads")}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const name = item.file.name;
          const percent = item.file.size > 0 ? Math.round((item.sent / item.file.size) * 100) : 0;
          return (
            <li key={item.id} className="flex flex-col gap-2">
              {item.state === "uploading" ? (
                <>
                  <p className="text-caption">{translate("drive.uploading", { name, percent })}</p>
                  <div
                    role="progressbar"
                    aria-label={name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="h-1.5 overflow-hidden rounded-full bg-admin-rule"
                  >
                    <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                </>
              ) : null}
              {item.state === "conflict" ? (
                <div role="alert" className="flex flex-col gap-2">
                  <p className="text-caption font-semibold">
                    {translate("drive.conflict", { name })}
                  </p>
                  <div className="flex flex-wrap gap-2">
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
              {item.state === "failed" ? (
                <div role="alert" className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 grow text-caption text-admin-danger">
                    {translate("drive.uploadFailed", {
                      name,
                      reason: errorMessage(item.error, translate, (seconds) =>
                        formatRetryTime(seconds, locale),
                      ),
                    })}
                  </p>
                  <AdminButton size="sm" onClick={() => onRetry(item)}>
                    {translate("ui.retry")}
                  </AdminButton>
                  <AdminButton size="sm" tone="quiet" onClick={() => onDismiss(item.id)}>
                    {translate("drive.dismiss")}
                  </AdminButton>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
