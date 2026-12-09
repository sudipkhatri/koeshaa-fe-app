"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { FormAlert } from "@/components/admin/FormAlert";
import { Modal } from "@/components/admin/Modal";
import { trackTask } from "@/lib/background-tasks";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useFolder, useMoveNodes } from "./api";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

const PAGE = 100;

/** Pick a folder to move items into, browsing from the top. */
export function MoveDialog({
  ids,
  currentFolder,
  onDone,
  onClose,
}: {
  ids: string[];
  currentFolder: string | null;
  onDone: () => void;
  onClose: () => void;
}) {
  const { locale, translate } = useMessages();
  const [path, setPath] = useState<Crumb[]>([]);
  const target = path.at(-1)?.id ?? null;
  const folder = useFolder(target, PAGE, null);
  const move = useMoveNodes();
  const folders = (folder.data?.items ?? []).filter(
    (node) => node.kind === "folder" && !ids.includes(node.id),
  );

  return (
    <Modal
      title={translate("drive.moveCount", { count: ids.length })}
      closeLabel={translate("drive.close")}
      onClose={onClose}
    >
      <Breadcrumbs path={path} onPick={setPath} />
      <ul className="flex max-h-72 min-h-32 flex-col overflow-y-auto rounded-xl border border-admin-border">
        {folders.length === 0 ? (
          <li className="px-4 py-6 text-center text-caption text-admin-faint">
            {translate(folder.isPending ? "ui.loading" : "drive.noSubfolders")}
          </li>
        ) : (
          folders.map((node) => (
            <li key={node.id} className="border-b border-admin-rule last:border-b-0">
              <button
                type="button"
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-4 text-left text-caption hover:bg-admin-page"
                onClick={() => setPath([...path, { id: node.id, name: node.name }])}
              >
                <AdminIcon name="folder" className="size-4.5 text-reward" />
                <span className="min-w-0 grow truncate">{node.name}</span>
                <AdminIcon name="chevronRight" className="size-4 text-admin-faint" />
              </button>
            </li>
          ))
        )}
      </ul>
      <FormAlert
        message={
          move.error
            ? errorMessage(move.error, translate, (seconds) => formatRetryTime(seconds, locale))
            : undefined
        }
      />
      <div className="flex justify-end gap-2">
        <AdminButton tone="quiet" onClick={onClose}>
          {translate("drive.cancel")}
        </AdminButton>
        <AdminButton
          pending={move.isPending}
          disabled={target === currentFolder}
          onClick={() =>
            void trackTask(
              { kind: "move", label: translate("drive.moveTo"), total: ids.length },
              () => move.mutateAsync({ ids, parentId: target }),
              {
                done: translate("admin.toast.done", { name: translate("drive.moveTo") }),
                failed: translate("admin.toast.failed", { name: translate("drive.moveTo") }),
              },
            ).then(onDone, () => undefined)
          }
        >
          {translate("drive.moveHere")}
        </AdminButton>
      </div>
    </Modal>
  );
}
