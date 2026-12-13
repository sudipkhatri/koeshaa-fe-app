"use client";

import type { ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import type { DriveNode } from "./api";
import type { NodeAction } from "./drive-columns";
import { formatBytes } from "./format";
import { ItemMenu } from "./ItemMenu";
import { NodeGlyph } from "./NodeGlyph";
import { ScanNote } from "./ScanNote";

function ItemCard({
  node,
  selected,
  onToggle,
  onAction,
  rowAction,
}: {
  node: DriveNode;
  selected: boolean;
  onToggle: (id: string, range: boolean) => void;
  onAction: (action: NodeAction, node: DriveNode) => void;
  rowAction?: (node: DriveNode) => ReactNode;
}) {
  const { locale, translate } = useMessages();
  const isFolder = node.kind === "folder";
  const detail = isFolder ? (
    translate("drive.folder")
  ) : node.scan_status && node.scan_status !== "clean" ? (
    <ScanNote status={node.scan_status} />
  ) : (
    formatBytes(node.size ?? 0, locale)
  );
  return (
    <li
      className={`group relative flex w-full items-center gap-2.5 rounded-xl border py-2 pr-1 pl-2.5 sm:w-60 ${selected ? "border-primary bg-admin-brand-soft" : "border-admin-border bg-admin-surface hover:border-admin-faint hover:bg-admin-subtle"}`}
    >
      {rowAction ? null : (
        <input
          type="checkbox"
          aria-label={translate("drive.selectNamed", { name: node.name })}
          checked={selected}
          className={`relative z-10 size-4 shrink-0 cursor-pointer accent-primary ${selected ? "" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"}`}
          onClick={(event) => onToggle(node.id, event.shiftKey)}
          onChange={() => undefined}
        />
      )}
      <NodeGlyph node={node} className="size-5" />
      <div className="min-w-0 grow">
        {isFolder && !rowAction ? (
          <button
            type="button"
            aria-label={translate("drive.openNamed", { name: node.name })}
            className="block w-full cursor-pointer truncate text-left text-caption font-semibold after:absolute after:inset-0"
            onClick={() => onAction("open", node)}
          >
            {node.name}
          </button>
        ) : (
          <p className="truncate text-caption font-semibold" title={node.name}>
            {node.name}
          </p>
        )}
        <p className="truncate text-micro text-admin-faint">{detail}</p>
      </div>
      <div className="relative z-10">
        {rowAction ? rowAction(node) : <ItemMenu node={node} onAction={onAction} />}
      </div>
    </li>
  );
}

/** Folders, then files, as the same compact cards, each with its "⋮" menu. */
export function DriveGrid({
  items,
  selected,
  onToggle,
  onAction,
  rowAction,
}: {
  items: DriveNode[];
  selected: ReadonlySet<string>;
  onToggle: (id: string, range: boolean) => void;
  onAction: (action: NodeAction, node: DriveNode) => void;
  rowAction?: (node: DriveNode) => ReactNode;
}) {
  const { translate } = useMessages();
  const groups = [
    { key: "folders", nodes: items.filter((node) => node.kind === "folder") },
    { key: "files", nodes: items.filter((node) => node.kind === "file") },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      {groups.map(({ key, nodes }) =>
        nodes.length === 0 ? null : (
          <section key={key} className="flex flex-col gap-2.5">
            <h3 className="text-caption text-admin-soft">
              {translate(key === "folders" ? "drive.foldersHeading" : "drive.filesHeading", {
                count: nodes.length,
              })}
            </h3>
            <ul className="flex flex-wrap gap-3">
              {nodes.map((node) => (
                <ItemCard
                  key={node.id}
                  node={node}
                  selected={selected.has(node.id)}
                  onToggle={onToggle}
                  onAction={onAction}
                  rowAction={rowAction}
                />
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
