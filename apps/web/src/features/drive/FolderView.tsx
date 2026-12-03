"use client";

import { useTable } from "@tanstack/react-table";
import { useCallback, useMemo, useRef, useState } from "react";

import { DataTable, TablePager, dataTableFeatures } from "@/components/ui/data-table";
import { FormAlert } from "@/components/admin/FormAlert";
import { AdminButton } from "@/components/admin/AdminButton";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import {
  useCreateFolder,
  useDownload,
  useFolder,
  useRename,
  useTrashNode,
  type DriveNode,
} from "./api";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { DriveGate } from "./DriveGate";
import { driveColumns, type NodeAction } from "./drive-columns";
import { NameForm } from "./NameForm";
import { UploadsPanel } from "./UploadsPanel";
import { usePaging } from "./usePaging";
import type { useUploads } from "./useUploads";
import { VersionsPanel } from "./VersionsPanel";

const noNodes: DriveNode[] = [];

type Editing = { kind: "folder" } | { kind: "rename"; node: DriveNode } | null;

export function FolderView({
  path,
  onPath,
  uploads,
}: {
  path: Crumb[];
  onPath: (next: Crumb[]) => void;
  uploads: ReturnType<typeof useUploads>;
}) {
  const { locale, translate } = useMessages();
  const folderId = path.at(-1)?.id ?? null;
  const paging = usePaging();
  const folder = useFolder(folderId, paging.pageSize, paging.cursor);
  const createFolder = useCreateFolder(folderId);
  const rename = useRename();
  const trash = useTrashNode();
  const download = useDownload();
  const [editing, setEditing] = useState<Editing>(null);
  const [versionsOf, setVersionsOf] = useState<DriveNode | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const items = folder.data?.items ?? noNodes;
  const nextCursor = folder.data?.nextCursor ?? null;
  const failure = trash.error ?? download.error;

  const { reset: resetPaging } = paging;
  const go = useCallback(
    (next: Crumb[]) => {
      resetPaging();
      setEditing(null);
      setVersionsOf(null);
      onPath(next);
    },
    [onPath, resetPaging],
  );

  const columns = useMemo(
    () =>
      driveColumns({
        locale,
        translate,
        busyId: download.isPending ? (download.variables ?? null) : null,
        onAction: (action: NodeAction, node: DriveNode) => {
          if (action === "open") go([...path, { id: node.id, name: node.name }]);
          if (action === "download") download.mutate(node.id);
          if (action === "versions") setVersionsOf(node);
          if (action === "rename") {
            rename.reset();
            setEditing({ kind: "rename", node });
          }
          if (action === "delete") trash.mutate(node.id);
        },
      }),
    [locale, translate, download, rename, trash, path, go],
  );
  const table = useTable({
    features: dataTableFeatures,
    data: items,
    columns,
    getRowId: (row) => row.id,
  });

  return (
    <div className="flex flex-col gap-4">
      <UploadsPanel
        items={uploads.items}
        onResolve={uploads.resolve}
        onRetry={uploads.retry}
        onDismiss={uploads.dismiss}
      />
      {versionsOf ? <VersionsPanel node={versionsOf} onClose={() => setVersionsOf(null)} /> : null}
      <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
        <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-3.5">
          <Breadcrumbs path={path} onPick={go} />
          <AdminButton
            tone="quiet"
            aria-expanded={editing?.kind === "folder"}
            onClick={() => {
              createFolder.reset();
              setEditing(editing?.kind === "folder" ? null : { kind: "folder" });
            }}
          >
            {translate("drive.newFolder")}
          </AdminButton>
          <AdminButton onClick={() => picker.current?.click()}>
            {translate("drive.addFile")}
          </AdminButton>
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            data-testid="drive-file-input"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length > 0) void uploads.start(files, folderId);
            }}
          />
        </div>
        {editing?.kind === "folder" ? (
          <NameForm
            label={translate("drive.folderName")}
            submitLabel={translate("drive.create")}
            pending={createFolder.isPending}
            error={createFolder.error}
            onSubmit={(name) => createFolder.mutate(name, { onSuccess: () => setEditing(null) })}
            onCancel={() => setEditing(null)}
          />
        ) : null}
        {editing?.kind === "rename" ? (
          <NameForm
            key={editing.node.id}
            label={translate("drive.renameNamed", { name: editing.node.name })}
            initial={editing.node.name}
            submitLabel={translate("drive.save")}
            pending={rename.isPending}
            error={rename.error}
            onSubmit={(name) =>
              rename.mutate({ id: editing.node.id, name }, { onSuccess: () => setEditing(null) })
            }
            onCancel={() => setEditing(null)}
          />
        ) : null}
        {failure ? (
          <div className="border-b border-admin-rule px-6 py-2.5">
            <FormAlert
              message={errorMessage(failure, translate, (seconds) =>
                formatRetryTime(seconds, locale),
              )}
            />
          </div>
        ) : null}
        <DriveGate
          query={folder}
          isEmpty={items.length === 0 && paging.onFirstPage}
          emptyTitle="drive.emptyFolder"
          emptyMessage="drive.emptyFolderBody"
        >
          <DataTable table={table} bare minWidth="min-w-150" roomy fetching={folder.isFetching} />
          <div className="border-t border-admin-rule">
            <TablePager
              shown={items.length}
              pageSize={paging.pageSize}
              onPageSize={paging.setPageSize}
              hasPrevious={!paging.onFirstPage}
              hasNext={nextCursor !== null}
              pending={folder.isFetching}
              onPrevious={paging.previous}
              onNext={() => {
                if (nextCursor) paging.next(nextCursor);
              }}
            />
          </div>
        </DriveGate>
      </section>
    </div>
  );
}
