"use client";

import { useTable } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

import { FormAlert } from "@/components/admin/FormAlert";
import { DataTable, TablePager, dataTableFeatures } from "@/components/ui/data-table";
import { trackTask } from "@/lib/background-tasks";
import { toast } from "@/lib/toast";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import {
  createFolder as createFolderIn,
  useCreateFolder,
  useDownload,
  useDownloadFolderZip,
  useFolder,
  useRename,
  useTrashNodes,
  type DriveNode,
} from "./api";
import { BulkBar } from "./BulkBar";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { FolderDialogs, type Editing } from "./FolderDialogs";
import { useDriveShortcuts } from "./useDriveShortcuts";
import { useSelection } from "./useSelection";
import type { Crumb } from "./Breadcrumbs";
import { DriveControls } from "./DriveControls";
import { DriveGate } from "./DriveGate";
import { DriveGrid } from "./DriveGrid";
import { driveColumns, type NodeAction } from "./drive-columns";
import { arrange, type FileType, type SortDirection, type SortKey } from "./drive-filter";
import { ensureFolders, groupByFolder } from "./folder-upload";
import { UploadPopover } from "./UploadPopover";
import { useLayoutChoice } from "./useLayoutChoice";
import { usePaging } from "./usePaging";
import type { UploadOutcome, useUploads } from "./useUploads";
import { VersionsPanel } from "./VersionsPanel";

const noNodes: DriveNode[] = [];

/** One folder: controls, grid or list, drop-to-upload, and the new folder / rename dialogs. */
export function FolderView({
  path,
  onOpen,
  uploads,
}: {
  path: Crumb[];
  onOpen: (folder: Crumb) => void;
  uploads: ReturnType<typeof useUploads>;
}) {
  const { locale, translate } = useMessages();
  const folderId = path.at(-1)?.id ?? null;
  const paging = usePaging();
  const folder = useFolder(folderId, paging.pageSize, paging.cursor);
  const createFolder = useCreateFolder();
  const trashMany = useTrashNodes();
  const rename = useRename();
  const download = useDownload();
  const downloadZip = useDownloadFolderZip();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<DriveNode[] | null>(null);
  const [versionsOf, setVersionsOf] = useState<DriveNode | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<FileType>("all");
  const [sort, setSort] = useState<SortKey>("name");
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [layout, setLayout] = useLayoutChoice();
  const [dragging, setDragging] = useState(false);
  const items = folder.data?.items ?? noNodes;
  const nextCursor = folder.data?.nextCursor ?? null;
  const shown = useMemo(
    () => arrange(items, { search, type, sort, direction }, locale),
    [items, search, type, sort, direction, locale],
  );
  const failure = trashMany.error ?? download.error ?? downloadZip.error;
  const order = useMemo(() => shown.map((node) => node.id), [shown]);
  const selection = useSelection(order);
  const picked = shown.filter((node) => selection.selected.has(node.id));
  const newFolder = useCallback(
    (parentId: string | null) => {
      createFolder.reset();
      setEditing({ kind: "folder", parentId });
    },
    [createFolder],
  );

  const onAction = useCallback(
    (action: NodeAction, node: DriveNode) => {
      if (action === "open") onOpen({ id: node.id, name: node.name });
      if (action === "download") {
        if (node.kind === "folder") downloadZip.mutate(node.id);
        else download.mutate(node.id);
      }
      if (action === "versions") setVersionsOf(node);
      if (action === "rename") {
        rename.reset();
        setEditing({ kind: "rename", node });
      }
      if (action === "delete") setDeleting([node]);
      if (action === "details") setEditing({ kind: "details", node });
      if (action === "subfolder") newFolder(node.id);
      if (action === "move") setEditing({ kind: "move", ids: [node.id] });
    },
    [onOpen, download, downloadZip, rename, newFolder],
  );
  const single = picked.length === 1 ? picked[0] : undefined;
  useDriveShortcuts({
    enabled: true,
    onOpen: () => {
      if (single?.kind === "folder") onAction("open", single);
    },
    onRename: () => {
      if (single) onAction("rename", single);
    },
    onDelete: () => {
      if (picked.length > 0) setDeleting(picked);
    },
    onNewFolder: () => newFolder(folderId),
    onSelectAll: selection.selectAll,
    onClear: selection.clear,
  });
  const columns = useMemo(
    () =>
      driveColumns({
        locale,
        translate,
        onAction,
        selected: selection.selected,
        onToggle: selection.toggle,
      }),
    [locale, translate, onAction, selection.selected, selection.toggle],
  );
  const table = useTable({
    features: dataTableFeatures,
    data: shown,
    columns,
    getRowId: (row) => row.id,
  });

  async function startUpload(files: File[]) {
    if (files.length === 0) return;
    const outcomes = await trackTask(
      {
        kind: "upload",
        label: translate("drive.upload"),
        total: files.length,
        detail: files[0]?.name,
      },
      () => runUpload(files),
    );
    const failed = outcomes.filter((outcome) => outcome === "failed").length;
    const done = outcomes.filter((outcome) => outcome === "done").length;
    if (failed > 0) {
      toast({
        variant: "error",
        title: translate("drive.uploadsFailed", { count: failed }),
        description: translate("drive.uploadsFailedHint"),
      });
    } else if (done > 0) {
      toast({
        variant: "success",
        title: translate("admin.toast.done", { name: translate("drive.upload") }),
        description: done === 1 ? files[0]?.name : translate("drive.itemCount", { count: done }),
      });
    }
  }

  async function runUpload(files: File[]): Promise<UploadOutcome[]> {
    const groups = groupByFolder(files);
    if (groups.size === 1 && groups.has("")) return uploads.start(files, folderId);
    const ids = await ensureFolders(groups.keys(), folderId, createFolderIn);
    const outcomes: UploadOutcome[] = [];
    for (const [dir, list] of groups)
      outcomes.push(...(await uploads.start(list, ids.get(dir) ?? folderId)));
    return outcomes;
  }

  return (
    <div className="flex flex-col gap-4">
      <DriveControls
        search={search}
        type={type}
        sort={sort}
        direction={direction}
        count={shown.length}
        layout={layout}
        canAdd
        onSearch={setSearch}
        onType={setType}
        onSort={setSort}
        onDirection={setDirection}
        onLayout={setLayout}
        onNewFolder={() => newFolder(folderId)}
        upload={<UploadPopover uploads={uploads} onFiles={(files) => void startUpload(files)} />}
      />
      {versionsOf ? <VersionsPanel node={versionsOf} onClose={() => setVersionsOf(null)} /> : null}
      <FormAlert
        message={
          failure
            ? errorMessage(failure, translate, (seconds) => formatRetryTime(seconds, locale))
            : undefined
        }
      />
      <section
        aria-label={translate("drive.files")}
        className={`relative min-h-64 rounded-2xl transition-colors ${dragging ? "bg-admin-brand-soft outline-2 outline-primary outline-dashed" : ""}`}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void startUpload(Array.from(event.dataTransfer.files));
        }}
      >
        {dragging ? (
          <p className="pointer-events-none absolute inset-x-0 top-6 z-10 text-center text-caption font-semibold text-admin-on-tint">
            {translate("drive.dropToUpload")}
          </p>
        ) : null}
        <DriveGate
          query={folder}
          isEmpty={items.length === 0 && paging.onFirstPage}
          emptyTitle="drive.emptyFolder"
          emptyMessage="drive.emptyFolderBody"
        >
          {shown.length === 0 ? (
            <p className="py-12 text-center text-caption text-admin-soft">
              {translate("drive.noMatch")}
            </p>
          ) : layout === "grid" ? (
            <DriveGrid
              items={shown}
              selected={selection.selected}
              onToggle={selection.toggle}
              onAction={onAction}
            />
          ) : (
            <div className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
              <DataTable table={table} bare minWidth="min-w-150" fetching={folder.isFetching} />
            </div>
          )}
          {paging.onFirstPage && nextCursor === null ? null : (
            <div className="mt-4 overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
              <TablePager
                pageIndex={paging.pageIndex}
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
          )}
        </DriveGate>
      </section>
      {picked.length > 0 ? (
        <BulkBar
          count={picked.length}
          canDownload={picked.some(
            (node) =>
              node.kind === "folder" || (node.kind === "file" && node.scan_status === "clean"),
          )}
          onDelete={() => setDeleting(picked)}
          onMove={() => setEditing({ kind: "move", ids: picked.map((node) => node.id) })}
          onDownload={() => {
            for (const node of picked) {
              if (node.kind === "folder") downloadZip.mutate(node.id);
              else if (node.scan_status === "clean") download.mutate(node.id);
            }
          }}
          onClear={selection.clear}
        />
      ) : null}
      {deleting ? (
        <ConfirmDeleteDialog
          nodes={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            const ids = deleting.map((node) => node.id);
            const name =
              deleting.length === 1
                ? (deleting[0]?.name ?? "")
                : translate("drive.itemCount", { count: deleting.length });
            setDeleting(null);
            void trackTask(
              { kind: "delete", label: translate("drive.delete"), total: ids.length },
              () => trashMany.mutateAsync(ids),
              {
                done: translate("drive.deletedToast", { name }),
                failed: translate("drive.deleteFailedToast", { name }),
              },
            ).then(selection.clear, () => undefined);
          }}
        />
      ) : null}
      <FolderDialogs
        editing={editing}
        folderId={folderId}
        createFolder={createFolder}
        rename={rename}
        onClose={() => setEditing(null)}
        onMoved={() => {
          setEditing(null);
          selection.clear();
        }}
      />
    </div>
  );
}
