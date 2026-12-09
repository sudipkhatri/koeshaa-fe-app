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
  const needsAnswer = uploads.items.some((item) => item.state !== "uploading");
  const shown = open || needsAnswer;
  useDismissibleMenu(open, close, root, trigger);
  const count = uploads.items.length;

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
          className="absolute top-full right-0 z-30 mt-2 flex w-80 max-w-sm sm:w-96 flex-col gap-3 rounded-2xl border border-admin-border bg-admin-surface p-4 shadow-card"
        >
          <h2 className="flex items-center gap-2 text-caption font-semibold">
            <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary-tint text-on-primary-tint">
              <AdminIcon name="upload" className="size-4" />
            </span>
            {translate("drive.uploads")}
          </h2>
          <div
            className={`flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-center text-caption ${over ? "border-primary bg-primary-tint" : "border-admin-dashed text-admin-soft"}`}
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
              className="cursor-pointer font-semibold text-primary underline"
              onClick={() => files.current?.click()}
            >
              {translate("drive.browseFiles")}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              className="cursor-pointer font-semibold text-primary underline"
              onClick={() => folder.current?.click()}
            >
              {translate("drive.browseFolder")}
            </button>
          </div>
          <UploadList
            items={uploads.items}
            onResolve={uploads.resolve}
            onRetry={uploads.retry}
            onDismiss={uploads.dismiss}
          />
        </section>
      ) : null}
    </div>
  );
}
