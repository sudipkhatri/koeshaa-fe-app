"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { AdminButton } from "@/features/admin/admin-ui";
import { formatDay } from "@/features/admin/format";

import type { DriveNode } from "./api";
import { formatBytes } from "./format";
import { ScanNote } from "./ScanNote";

const helper = createColumnHelper<DataTableFeatures, DriveNode>();

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

export type NodeAction = "open" | "download" | "versions" | "rename" | "delete";

function FolderGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="size-4.5 shrink-0 text-primary"
    >
      <path
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h3.2l1.6 1.8h6.2A1.5 1.5 0 0 1 17 8.3v6.2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="size-4.5 shrink-0 text-admin-soft"
    >
      <path d="M5.5 3h6l3 3v11h-9Z M11.5 3v3h3" strokeLinejoin="round" />
    </svg>
  );
}

export function driveColumns(opts: {
  locale: Locale;
  translate: Translate;
  busyId: string | null;
  onAction: (action: NodeAction, node: DriveNode) => void;
}) {
  const { locale, translate, busyId, onAction } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("drive.name"),
      cell: (info) => {
        const node = info.row.original;
        if (node.kind === "folder") {
          return (
            <button
              type="button"
              aria-label={translate("drive.openNamed", { name: node.name })}
              onClick={() => onAction("open", node)}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 text-left font-semibold hover:text-primary md:min-h-0"
            >
              <FolderGlyph />
              {node.name}
            </button>
          );
        }
        return (
          <span className="inline-flex items-center gap-2.5 font-medium">
            <FileGlyph />
            {node.name}
          </span>
        );
      },
    }),
    helper.accessor((row) => row.size ?? 0, {
      id: "size",
      header: translate("drive.size"),
      meta: { muted: true },
      cell: (info) => {
        const node = info.row.original;
        if (node.kind === "folder") return translate("drive.folder");
        if (node.scan_status && node.scan_status !== "clean") {
          return <ScanNote status={node.scan_status} />;
        }
        return formatBytes(info.getValue(), locale);
      },
    }),
    helper.accessor("updated_at", {
      header: translate("drive.updated"),
      meta: { muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("drive.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => {
        const node = info.row.original;
        const busy = busyId === node.id;
        const isFile = node.kind === "file";
        return (
          <span className="inline-flex flex-wrap justify-end gap-1.5">
            {isFile && node.scan_status === "clean" ? (
              <AdminButton
                size="sm"
                tone="quiet"
                pending={busy}
                aria-label={translate("drive.downloadNamed", { name: node.name })}
                onClick={() => onAction("download", node)}
              >
                {translate("drive.download")}
              </AdminButton>
            ) : null}
            {isFile ? (
              <AdminButton
                size="sm"
                tone="quiet"
                aria-label={translate("drive.versionsNamed", { name: node.name })}
                onClick={() => onAction("versions", node)}
              >
                {translate("drive.versions")}
              </AdminButton>
            ) : null}
            <AdminButton
              size="sm"
              tone="quiet"
              aria-label={translate("drive.renameNamed", { name: node.name })}
              onClick={() => onAction("rename", node)}
            >
              {translate("drive.rename")}
            </AdminButton>
            <AdminButton
              size="sm"
              tone="dangerQuiet"
              aria-label={translate("drive.deleteNamed", { name: node.name })}
              onClick={() => onAction("delete", node)}
            >
              {translate("drive.delete")}
            </AdminButton>
          </span>
        );
      },
    }),
  ]);
}
