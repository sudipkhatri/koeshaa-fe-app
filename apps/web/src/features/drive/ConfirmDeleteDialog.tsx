"use client";

import { AdminButton } from "@/components/admin/AdminButton";
import { Modal } from "@/components/admin/Modal";
import { useMessages } from "@/lib/locale";

import type { DriveNode } from "./api";

/** Asks before moving files or folders to Deleted files. */
export function ConfirmDeleteDialog({
  nodes,
  onCancel,
  onConfirm,
}: {
  nodes: DriveNode[];
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { translate } = useMessages();
  const only = nodes.length === 1 ? nodes[0] : undefined;
  const hasFolder = nodes.some((node) => node.kind === "folder");
  return (
    <Modal
      title={
        only
          ? translate("drive.confirmDeleteOne", { name: only.name })
          : translate("drive.confirmDeleteMany", { count: nodes.length })
      }
      closeLabel={translate("admin.closePanel")}
      onClose={onCancel}
    >
      <p className="text-caption text-admin-soft">
        {translate(hasFolder ? "drive.confirmDeleteFolderBody" : "drive.confirmDeleteBody")}
      </p>
      <div className="flex justify-end gap-2.5">
        <AdminButton tone="quiet" onClick={onCancel}>
          {translate("admin.cancel")}
        </AdminButton>
        <AdminButton tone="danger" onClick={onConfirm}>
          {translate("drive.delete")}
        </AdminButton>
      </div>
    </Modal>
  );
}
