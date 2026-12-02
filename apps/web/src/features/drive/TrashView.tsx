"use client";

import { TablePager } from "@/components/ui/data-table";
import { FormAlert } from "@/features/account/AccountCard";
import { AdminButton } from "@/features/admin/admin-ui";
import { formatDay } from "@/features/admin/format";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useRestore, useTrash } from "./api";
import { DriveGate } from "./DriveGate";
import { formatBytes } from "./format";
import { usePaging } from "./usePaging";

export function TrashView() {
  const { locale, translate } = useMessages();
  const paging = usePaging();
  const trash = useTrash(paging.pageSize, paging.cursor);
  const restore = useRestore();
  const items = trash.data?.items ?? [];
  const nextCursor = trash.data?.nextCursor ?? null;

  return (
    <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <p className="border-b border-admin-rule px-6 py-3.5 text-caption text-admin-soft">
        {translate("drive.trashNote")}
      </p>
      {restore.error ? (
        <div className="border-b border-admin-rule px-6 py-2.5">
          <FormAlert
            message={errorMessage(restore.error, translate, (seconds) =>
              formatRetryTime(seconds, locale),
            )}
          />
        </div>
      ) : null}
      <DriveGate
        query={trash}
        isEmpty={items.length === 0 && paging.onFirstPage}
        emptyTitle="drive.emptyTrash"
        emptyMessage="drive.emptyTrashBody"
      >
        <ul aria-busy={trash.isFetching || undefined}>
          {items.map((node) => (
            <li
              key={node.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-admin-rule px-6 py-3 last:border-b-0"
            >
              <span className="min-w-0 grow font-medium">{node.name}</span>
              <span className="text-caption text-admin-soft">
                {node.kind === "folder"
                  ? translate("drive.folder")
                  : formatBytes(node.size ?? 0, locale)}
              </span>
              {node.trashed_at ? (
                <span className="text-caption text-admin-soft">
                  {translate("drive.deletedOn", { date: formatDay(node.trashed_at, locale) })}
                </span>
              ) : null}
              <AdminButton
                size="sm"
                tone="quiet"
                pending={restore.isPending && restore.variables === node.id}
                aria-label={translate("drive.restoreNamed", { name: node.name })}
                onClick={() => restore.mutate(node.id)}
              >
                {translate("drive.restore")}
              </AdminButton>
            </li>
          ))}
        </ul>
        <div className="border-t border-admin-rule">
          <TablePager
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
      </DriveGate>
    </section>
  );
}
