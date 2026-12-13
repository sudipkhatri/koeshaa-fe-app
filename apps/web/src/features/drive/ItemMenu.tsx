"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { useDismissibleMenu } from "@/features/session";
import { useMessages } from "@/lib/locale";

import type { DriveNode } from "./api";
import type { NodeAction } from "./drive-columns";
import { NodeGlyph } from "./NodeGlyph";

type MenuItem = {
  action: NodeAction;
  label: string;
  icon: AdminIconName;
  hint?: string;
  keys?: string;
  danger?: boolean;
};

/** The "⋮" menu on a drive item, grouped, with icons and keyboard hints. */
export function ItemMenu({
  node,
  onAction,
}: {
  node: DriveNode;
  onAction: (action: NodeAction, node: DriveNode) => void;
}) {
  const { translate } = useMessages();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissibleMenu(open, close, root, trigger);
  const placement = useAnchoredMenu(open, trigger);
  const isFile = node.kind === "file";
  const groups: MenuItem[][] = [
    [
      ...(isFile
        ? []
        : [
            {
              action: "open" as const,
              label: translate("drive.open"),
              icon: "folder" as const,
              hint: "↵",
              keys: "Enter",
            },
          ]),
      { action: "details", label: translate("drive.details"), icon: "info" },
    ],
    [
      ...(isFile
        ? node.scan_status === "clean"
          ? [
              {
                action: "download" as const,
                label: translate("drive.download"),
                icon: "arrowDown" as const,
              },
            ]
          : []
        : [
            {
              action: "download" as const,
              label: translate("drive.downloadZip"),
              icon: "arrowDown" as const,
            },
          ]),
      ...(isFile
        ? [
            {
              action: "versions" as const,
              label: translate("drive.versions"),
              icon: "refresh" as const,
            },
          ]
        : []),
    ],
    [
      ...(isFile
        ? []
        : [
            {
              action: "subfolder" as const,
              label: translate("drive.newSubfolder"),
              icon: "folderPlus" as const,
              hint: "N",
              keys: "N",
            },
          ]),
      { action: "rename", label: translate("drive.rename"), icon: "file", hint: "F2", keys: "F2" },
      { action: "move", label: translate("drive.moveToEllipsis"), icon: "arrowRight" },
    ],
    [
      {
        action: "delete",
        label: translate("drive.delete"),
        icon: "trash",
        hint: "Del",
        keys: "Delete",
        danger: true,
      },
    ],
  ];
  const shownGroups = groups.filter((group) => group.length > 0);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={translate("drive.moreActions", { name: node.name })}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-admin-soft hover:bg-admin-subtle hover:text-admin-ink"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
      >
        <AdminIcon name="more" className="size-4.5" />
      </button>
      {open
        ? createPortal(
            <div
              role="menu"
              onMouseDown={(event) => event.stopPropagation()}
              aria-label={node.name}
              style={placement}
              className="z-50 flex w-60 flex-col rounded-2xl bg-admin-surface shadow-soft p-1 shadow-menu"
            >
              <p className="flex items-center gap-2 px-3 py-2 text-caption font-semibold">
                <NodeGlyph node={node} className="size-4.5" />
                <span className="truncate">{node.name}</span>
              </p>
              {shownGroups.map((group, index) => (
                <div key={index} role="none" className="border-t border-admin-rule py-1">
                  {group.map((item) => (
                    <button
                      key={item.action}
                      type="button"
                      role="menuitem"
                      aria-keyshortcuts={item.keys}
                      className={`flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-caption hover:bg-admin-subtle ${item.danger ? "text-admin-danger" : "text-admin-ink"}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpen(false);
                        onAction(item.action, node);
                      }}
                    >
                      <AdminIcon name={item.icon} className="size-4 shrink-0 opacity-70" />
                      <span className="grow">{item.label}</span>
                      {item.hint ? (
                        <kbd
                          aria-hidden="true"
                          className="rounded border border-admin-border px-1.5 font-sans text-micro text-admin-faint"
                        >
                          {item.hint}
                        </kbd>
                      ) : null}
                    </button>
                  ))}
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
