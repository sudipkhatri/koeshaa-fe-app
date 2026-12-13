"use client";

import { useCallback, useRef, useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { useDismissibleMenu } from "@/features/session";
import { useMessages } from "@/lib/locale";

import { UploadList } from "./UploadList";
import type { useUploads } from "./useUploads";

const folderPicker = { webkitdirectory: "" } as Record<string, string>;

/** The Upload button and its panel: drop zone, browse files or a folder, and progress. */
export function UploadPopover({
  uploads,
  onFiles,
}: {
  uploads: ReturnType<typeof useUploads>;
  onFiles: (files: File[]) => void;
}) {
  const { translate } = useMessages();
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const [tab, setTab] = useState<"progress" | "done">("progress");
  const active = uploads.items.filter((item) => item.state !== "done");
  const finished = uploads.items.filter((item) => item.state === "done");
  const needsAnswer = uploads.items.some(
    (item) => item.state === "conflict" || item.state === "failed",
  );
  const shown = open || needsAnswer;
  useDismissibleMenu(open, close, root, trigger);
  const count = active.length;

  function take(list: FileList | null) {
    const picked = Array.from(list ?? []);
    if (picked.length > 0) onFiles(picked);
  }

  return (
    <div ref={root} className="relative">
      <AdminButton
        ref={trigger}
        aria-expanded={shown}
        aria-haspopup="dialog"
        size="compact"
        onClick={() => setOpen((current) => !current)}
      >
        <AdminIcon name="upload" className="size-4" />
        {translate("drive.upload")}
        {count > 0 ? (
          <span className="rounded-full bg-on-primary px-1.5 text-micro text-primary tabular-nums">
            {count}
          </span>
        ) : null}
      </AdminButton>
      <input
        ref={files}
        type="file"
        multiple
        hidden
        data-testid="drive-file-input"
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={folder}
        type="file"
        multiple
        hidden
        data-testid="drive-folder-input"
        {...folderPicker}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />
      {shown ? (
        <section
          aria-label={translate("drive.uploads")}
          className="absolute top-full right-0 z-30 mt-2 flex w-80 max-w-sm sm:w-96 flex-col gap-3 rounded-2xl bg-admin-surface shadow-soft p-4 shadow-menu"
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="flex items-center gap-2 text-caption font-semibold">
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-admin-brand-soft text-admin-on-tint">
                <AdminIcon name="upload" className="size-4" />
              </span>
              {translate("drive.uploads")}
              {uploads.items.length > 0 ? (
                <span className="rounded-full bg-admin-rule px-1.5 text-micro text-admin-quiet tabular-nums">
                  {uploads.items.length}
                </span>
              ) : null}
            </h2>
            {finished.length > 0 ? (
              <p className="pl-9 text-micro text-admin-soft">
                {translate("drive.uploadedCount", { count: finished.length })}
              </p>
            ) : null}
          </div>
          <div role="tablist" className="-mx-4 grid grid-cols-2 border-b border-admin-rule">
            {(
              [
                ["progress", translate("drive.inProgress"), active.length],
                ["done", translate("drive.doneTab"), finished.length],
              ] as const
            ).map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`min-h-10 cursor-pointer border-b-2 text-caption font-semibold ${tab === id ? "border-primary text-admin-ink" : "border-transparent text-admin-soft hover:text-admin-ink"}`}
                onClick={() => setTab(id)}
              >
                {label} <span className="text-admin-faint tabular-nums">{n}</span>
              </button>
            ))}
          </div>
          <div
            className={`flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-center text-caption ${over ? "border-primary bg-admin-brand-soft" : "border-admin-dashed text-admin-soft"}`}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setOver(false);
              take(event.dataTransfer.files);
            }}
          >
            <AdminIcon name="upload" className="size-4" />
            {translate("drive.dropOrBrowse")}
            <button
              type="button"
              className="cursor-pointer font-semibold text-primary hover:text-primary-pressed"
              onClick={() => files.current?.click()}
            >
              {translate("drive.browseFiles")}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              className="cursor-pointer font-semibold text-primary hover:text-primary-pressed"
              onClick={() => folder.current?.click()}
            >
              {translate("drive.browseFolder")}
            </button>
          </div>
          <UploadList
            items={tab === "progress" ? active : finished}
            empty={translate(tab === "progress" ? "drive.nothingUploading" : "drive.nothingDone")}
            onResolve={uploads.resolve}
            onRetry={uploads.retry}
            onDismiss={uploads.dismiss}
          />
          {finished.length > 0 ? (
            <div className="-mx-4 -mb-4 border-t border-admin-rule px-4 py-2.5">
              <AdminButton size="sm" tone="quiet" onClick={uploads.clearFinished}>
                {translate("drive.clearFinished")}
              </AdminButton>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
