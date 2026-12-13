"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { QueryGate } from "@/components/admin/QueryGate";
import {
  DataTable,
  DataTableToolbar,
  SelectionBar,
  dataTableFeatures,
  TableCard,
  useClientPager,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { useStreams } from "./curriculum-api";
import type { StreamRow } from "./StreamActions";
import { StreamForm } from "./StreamForm";
import { streamsColumns } from "./streams-columns";

const emptyStreams: StreamRow[] = [];

export function StreamsPanel({
  includeRetired,
  onIncludeRetiredChange,
}: {
  includeRetired: boolean;
  onIncludeRetiredChange: (next: boolean) => void;
}) {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const streams = useStreams(includeRetired);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const list = streams.data ?? emptyStreams;
  const editing = list.find((stream) => stream.id === editingId);

  const columns = useMemo(
    () =>
      streamsColumns({
        locale,
        translate,
        onEdit: (streamId) => {
          setEditingId(streamId);
          setAdding(false);
        },
      }),
    [locale, translate],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: list,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => row.id,
  });
  const pager = useClientPager(table);

  return (
    <section className="flex min-h-0 min-w-0 flex-col gap-4">
      {adding ? <StreamForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <StreamForm key={editing.id} stream={editing} onDone={() => setEditingId(null)} />
      ) : null}

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="streams.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "curriculum"] })
          }
          actions={
            <>
              <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={includeRetired}
                  onChange={(event) => onIncludeRetiredChange(event.target.checked)}
                />
                <span className="text-caption">{translate("admin.showRetired")}</span>
              </label>
              <AdminButton
                size="toolbar"
                aria-expanded={adding}
                onClick={() => {
                  setAdding((open) => !open);
                  setEditingId(null);
                }}
              >
                <AdminIcon name="plus" className="size-3.5" />
                {translate("admin.addStream")}
              </AdminButton>
            </>
          }
        />

        <QueryGate
          query={streams}
          isEmpty={list.length === 0}
          emptyTitle="admin.emptyStreams"
          emptyMessage="admin.emptyStreamsBody"
        >
          <SelectionBar table={table} exportName="streams.csv" />
          <DataTable
            table={table}
            pageWindow={pager.pageWindow}
            footer={pager.footer}
            minWidth="min-w-150"
            fetching={streams.isFetching && !streams.isLoading}
          />
        </QueryGate>
      </TableCard>
      <p className="text-caption text-admin-soft">{translate("admin.streamCodeFixed")}</p>
    </section>
  );
}
