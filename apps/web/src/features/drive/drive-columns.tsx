"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import type { ReactNode } from "react";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { formatDay } from "@/lib/format";

import type { DriveNode } from "./api";
import { formatBytes } from "./format";
import { ItemMenu } from "./ItemMenu";
import { NodeGlyph } from "./NodeGlyph";
import { ScanNote } from "./ScanNote";

const helper = createColumnHelper<DataTableFeatures, DriveNode>();

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

export type NodeAction =
  "open" | "details" | "download" | "versions" | "subfolder" | "rename" | "move" | "delete";

export function driveColumns(opts: {
  locale: Locale;
  translate: Translate;
  onAction: (action: NodeAction, node: DriveNode) => void;
  selected: ReadonlySet<string>;
  onToggle: (id: string, range: boolean) => void;
  /** Trash: replaces the checkbox, folder link and "⋮" menu with this one action. */
  rowAction?: (node: DriveNode) => ReactNode;
}) {
  const { locale, translate, onAction, selected, onToggle, rowAction } = opts;
  const columns = helper.columns([
    helper.display({
      id: "select",
      header: () => <span className="sr-only">{translate("drive.selection")}</span>,
      cell: (info) => {
        const node = info.row.original;
        return (
          <input
            type="checkbox"
            aria-label={translate("drive.selectNamed", { name: node.name })}
            checked={selected.has(node.id)}
            className="size-4 cursor-pointer accent-primary"
            onClick={(event) => onToggle(node.id, event.shiftKey)}
            onChange={() => undefined}
          />
        );
      },
    }),
    helper.accessor("name", {
      header: translate("drive.name"),
      cell: (info) => {
        const node = info.row.original;
        if (node.kind === "folder" && !rowAction) {
          return (
            <button
              type="button"
              aria-label={translate("drive.openNamed", { name: node.name })}
              onClick={() => onAction("open", node)}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 text-left font-semibold hover:text-primary md:min-h-0"
            >
              <NodeGlyph node={node} />
              {node.name}
            </button>
          );
        }
        return (
          <span className="inline-flex items-center gap-2.5 font-medium">
            <NodeGlyph node={node} />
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
    helper.accessor((row) => (rowAction ? (row.trashed_at ?? row.updated_at) : row.updated_at), {
      id: "updated",
      header: translate(rowAction ? "drive.deleted" : "drive.updated"),
      meta: { muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("drive.actions")}</span>,
      meta: { align: "right" },
      cell: (info) =>
        rowAction ? (
          rowAction(info.row.original)
        ) : (
          <ItemMenu node={info.row.original} onAction={onAction} />
        ),
    }),
  ]);
  return rowAction ? columns.slice(1) : columns;
}
