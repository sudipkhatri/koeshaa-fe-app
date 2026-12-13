"use client";

import { useMemo } from "react";
import { useTable } from "@tanstack/react-table";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { FormAlert } from "@/components/admin/FormAlert";
import { DataTable, TablePager, dataTableFeatures } from "@/components/ui/data-table";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useRestore, useTrash, type DriveNode } from "./api";
import { driveColumns } from "./drive-columns";
import { DriveGate } from "./DriveGate";
import { DriveGrid } from "./DriveGrid";
import { usePaging } from "./usePaging";
import { useLayoutChoice } from "./useLayoutChoice";

const none: ReadonlySet<string> = new Set();
const noop = () => undefined;

/** Trashed items in the same grid or list as Drive, each with a Restore button. */
export function TrashView() {
  const { locale, translate } = useMessages();
  const paging = usePaging();
  const trash = useTrash(paging.pageSize, paging.cursor);
  const restore = useRestore();
  const [layout] = useLayoutChoice();
  const items = useMemo(() => trash.data?.items ?? [], [trash.data]);
  const nextCursor = trash.data?.nextCursor ?? null;

  const rowAction = useMemo(
    () =>
      function RestoreButton(node: DriveNode) {
        return (
          <AdminButton
            size="icon"
            tone="quiet"
            pending={restore.isPending && restore.variables === node.id}
            aria-label={translate("drive.restoreNamed", { name: node.name })}
            title={translate("drive.restore")}
            onClick={() => restore.mutate(node.id)}
          >
            <AdminIcon name="restore" className="size-4" />
          </AdminButton>
        );
      },
    [restore, translate],
  );
  const columns = useMemo(
    () =>
      driveColumns({
        locale,
        translate,
        onAction: noop,
        selected: none,
        onToggle: noop,
        rowAction,
      }),
    [locale, translate, rowAction],
  );
  const table = useTable({
    features: dataTableFeatures,
    data: items,
    columns,
    getRowId: (row) => row.id,
  });

  return (
    <section className="flex flex-col gap-4">
      <p className="text-caption text-admin-soft">{translate("drive.trashNote")}</p>
      {restore.error ? (
        <FormAlert
          message={errorMessage(restore.error, translate, (seconds) =>
            formatRetryTime(seconds, locale),
          )}
        />
      ) : null}
      <DriveGate
        query={trash}
        isEmpty={items.length === 0 && paging.onFirstPage}
        emptyTitle="drive.emptyTrash"
        emptyMessage="drive.emptyTrashBody"
      >
        {layout === "grid" ? (
          <DriveGrid
            items={items}
            selected={none}
            onToggle={noop}
            onAction={noop}
            rowAction={rowAction}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
            <DataTable table={table} bare minWidth="min-w-150" fetching={trash.isFetching} />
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
              pending={trash.isFetching}
              onPrevious={paging.previous}
              onNext={() => {
                if (nextCursor) paging.next(nextCursor);
              }}
            />
          </div>
        )}
      </DriveGate>
    </section>
  );
}
