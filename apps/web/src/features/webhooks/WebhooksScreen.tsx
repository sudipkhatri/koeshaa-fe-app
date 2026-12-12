"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import {
  DataTable,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminPage } from "@/components/admin/AdminPage";
import { flattenPages } from "@/lib/pagination";
import { useWebhooks } from "./webhooks-api";
import { LoadMore, QueryGate } from "@/components/admin/QueryGate";
import { ADD_WEBHOOK_ID, AddWebhook, SigningSecret } from "./WebhookForm";
import { webhooksColumns } from "./webhooks-columns";
import { useWebhooksTableStore } from "./webhooks-table-store";

export function WebhooksScreen() {
  const { translate } = useMessages();
  const queryClient = useQueryClient();
  const webhooks = useWebhooks();
  const [secret, setSecret] = useState<string | null>(null);
  const sorting = useWebhooksTableStore((s) => s.sorting);
  const setSorting = useWebhooksTableStore((s) => s.setSorting);
  const rows = useMemo(() => flattenPages(webhooks.data), [webhooks.data]);

  const columns = useMemo(() => webhooksColumns({ translate }), [translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <AdminPage
      icon="webhooks"
      description={translate("admin.pageInfo.webhooks")}
      title={translate("admin.webhooks")}
      gap="gap-4"
    >
      {secret ? (
        <SigningSecret key={secret} secret={secret} onDone={() => setSecret(null)} />
      ) : null}
      <SelectionBar table={table} exportName="webhooks.csv" />

      <TableCard>
        <DataTableToolbar
          actions={
            <AdminButton
              size="toolbar"
              onClick={() => document.getElementById(ADD_WEBHOOK_ID)?.scrollIntoView()}
            >
              {translate("admin.addWebhook")}
            </AdminButton>
          }
          table={table}
          exportName="webhooks.csv"
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "webhooks"] })}
        />

        <QueryGate
          query={webhooks}
          isEmpty={rows.length === 0}
          emptyTitle="admin.emptyWebhooks"
          emptyMessage="admin.emptyWebhooksBody"
        >
          <DataTable
            table={table}
            fetching={webhooks.isFetching && !webhooks.isLoading}
            footer={
              <LoadMore
                hasNextPage={webhooks.hasNextPage}
                pending={webhooks.isFetchingNextPage}
                onLoad={() => void webhooks.fetchNextPage()}
              />
            }
          />
        </QueryGate>
      </TableCard>
      <AddWebhook onCreated={setSecret} />
    </AdminPage>
  );
}
