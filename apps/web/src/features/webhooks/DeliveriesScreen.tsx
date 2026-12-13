"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import {
  DataTable,
  TablePager,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { ChoiceField } from "@/components/ui/TextField";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { ApiNote, ApiTag } from "@/components/admin/ApiNote";
import { AdminPage } from "@/components/admin/AdminPage";
import { CHANNELS, deliveriesColumns, STATUSES, type DeliveryRow } from "./deliveries-columns";
import { useDeliveriesPage } from "./deliveries-api";
import { useDeliveriesTableStore } from "./deliveries-table-store";
import { QueryGate } from "@/components/admin/QueryGate";

type DeliveryStatus = components["schemas"]["DeliveryStatus"];
type Channel = components["schemas"]["Channel"];

const emptyDeliveries: DeliveryRow[] = [];

export function DeliveriesScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const status = useDeliveriesTableStore((s) => s.status);
  const channel = useDeliveriesTableStore((s) => s.channel);
  const pageSize = useDeliveriesTableStore((s) => s.pageSize);
  const cursors = useDeliveriesTableStore((s) => s.cursors);
  const sorting = useDeliveriesTableStore((s) => s.sorting);
  const setStatus = useDeliveriesTableStore((s) => s.setStatus);
  const setChannel = useDeliveriesTableStore((s) => s.setChannel);
  const setPageSize = useDeliveriesTableStore((s) => s.setPageSize);
  const setSorting = useDeliveriesTableStore((s) => s.setSorting);
  const pushCursor = useDeliveriesTableStore((s) => s.pushCursor);
  const popCursor = useDeliveriesTableStore((s) => s.popCursor);

  const cursor = cursors[cursors.length - 1] ?? null;
  const page = useDeliveriesPage(
    status === "" ? null : status,
    channel === "" ? null : channel,
    pageSize,
    cursor,
  );
  const deliveries = page.data?.items ?? emptyDeliveries;
  const nextCursor = page.data?.nextCursor ?? null;

  const columns = useMemo(() => deliveriesColumns({ locale, translate }), [locale, translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: deliveries,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <AdminPage
      icon="deliveries"
      description={translate("admin.pageInfo.deliveries")}
      title={translate("admin.deliveries")}
      gap="gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={translate("admin.deliveryStatus.sent")} />
        <Stat label={translate("admin.deliveryStatus.pending")} />
        <Stat label={translate("admin.retrying")} tone="text-on-reward-tint" />
        <Stat label={translate("admin.deliveryStatus.failed")} tone="text-admin-danger" />
      </div>
      <ApiNote what={translate("admin.deliveryCountsWhat")} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-50">
          <ChoiceField
            label={translate("admin.status")}
            value={status}
            onChange={(event) => setStatus(event.target.value as DeliveryStatus | "")}
          >
            <option value="">{translate("admin.allStatuses")}</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.deliveryStatus.${item}`)}
              </option>
            ))}
          </ChoiceField>
        </div>
        <div className="w-full sm:w-50">
          <ChoiceField
            label={translate("admin.channel")}
            value={channel}
            onChange={(event) => setChannel(event.target.value as Channel | "")}
          >
            <option value="">{translate("admin.allChannels")}</option>
            {CHANNELS.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.deliveryChannel.${item}`)}
              </option>
            ))}
          </ChoiceField>
        </div>
        <AdminButton tone="quiet" size="lg" disabled>
          {translate("admin.exportCsv")}
        </AdminButton>
        <ApiTag />
      </div>
      <SelectionBar table={table} exportName="deliveries.csv" />

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="deliveries.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "deliveries"] })
          }
        />

        <QueryGate
          query={page}
          isEmpty={deliveries.length === 0 && cursors.length === 1}
          emptyTitle="admin.emptyDeliveries"
          emptyMessage="admin.emptyDeliveriesBody"
        >
          <DataTable
            table={table}
            minWidth="min-w-260"
            fetching={page.isFetching && !page.isLoading}
            footer={
              <TablePager
                pageIndex={cursors.length - 1}
                shown={deliveries.length}
                pageSize={pageSize}
                onPageSize={setPageSize}
                hasPrevious={cursors.length > 1}
                hasNext={nextCursor !== null}
                pending={page.isFetching}
                onPrevious={popCursor}
                onNext={() => pushCursor(nextCursor)}
              />
            }
          />
        </QueryGate>
      </TableCard>
      <p className="text-caption text-admin-soft">{translate("admin.deliveryMaskNote")}</p>
    </AdminPage>
  );
}

function Stat({ label, tone = "text-admin-ink" }: { label: string; tone?: string }) {
  return (
    <article className="flex flex-col gap-0.5 rounded-2xl bg-admin-surface shadow-soft px-4 py-3.5">
      <p className="text-micro font-semibold tracking-wider text-admin-soft uppercase">{label}</p>
      <p className={`text-greeting font-bold tabular-nums ${tone}`}>—</p>
    </article>
  );
}
