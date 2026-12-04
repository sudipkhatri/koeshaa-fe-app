"use client";

import { Modal } from "@/components/admin/Modal";
import { useMessages } from "@/lib/locale";

import type { DriveNode, useCreateFolder, useRename } from "./api";
import { DetailsDialog } from "./DetailsDialog";
import { MoveDialog } from "./MoveDialog";
import { NameForm } from "./NameForm";

export type Editing =
  | { kind: "folder"; parentId: string | null }
  | { kind: "rename"; node: DriveNode }
  | { kind: "move"; ids: string[] }
  | { kind: "details"; node: DriveNode }
  | null;

/** The folder view's dialogs: details, move, new folder or subfolder, and rename. */
export function FolderDialogs({
  editing,
  folderId,
  createFolder,
  rename,
  onClose,
  onMoved,
}: {
  editing: Editing;
  folderId: string | null;
  createFolder: ReturnType<typeof useCreateFolder>;
  rename: ReturnType<typeof useRename>;
  onClose: () => void;
  onMoved: () => void;
}) {
  const { translate } = useMessages();
  return (
    <>
      {editing?.kind === "details" ? (
        <DetailsDialog node={editing.node} onClose={() => onClose()} />
      ) : null}
      {editing?.kind === "move" ? (
        <MoveDialog ids={editing.ids} currentFolder={folderId} onClose={onClose} onDone={onMoved} />
      ) : null}
      {editing?.kind === "folder" || editing?.kind === "rename" ? (
        <Modal
          title={
            editing.kind === "folder"
              ? translate(editing.parentId === folderId ? "drive.newFolder" : "drive.newSubfolder")
              : translate("drive.renameNamed", { name: editing.node.name })
          }
          closeLabel={translate("drive.close")}
          onClose={() => onClose()}
        >
          {editing.kind === "folder" ? (
            <NameForm
              label={translate("drive.folderName")}
              submitLabel={translate("drive.create")}
              pending={createFolder.isPending}
              error={createFolder.error}
              onSubmit={(name) =>
                createFolder.mutate(
                  { name, parentId: editing.parentId },
                  { onSuccess: () => onClose() },
                )
              }
              onCancel={() => onClose()}
            />
          ) : (
            <NameForm
              key={editing.node.id}
              label={translate("drive.newName")}
              initial={editing.node.name}
              submitLabel={translate("drive.save")}
              pending={rename.isPending}
              error={rename.error}
              onSubmit={(name) =>
                rename.mutate({ id: editing.node.id, name }, { onSuccess: () => onClose() })
              }
              onCancel={() => onClose()}
            />
          )}
        </Modal>
      ) : null}
    </>
  );
}
