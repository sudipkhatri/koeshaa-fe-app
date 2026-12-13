"use client";

import { FilterPills } from "@/components/ui/FilterPills";

import { toast } from "@/lib/toast";
import type { components } from "@keoshaa/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  DataTable,
  DataTableToolbar,
  TablePager,
  dataTableFeatures,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { SEARCH_DEBOUNCE_MS } from "@/lib/create-cursor-list-store";
import { useMessages } from "@/lib/locale";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

import { accountsColumns, type AccountRow } from "./accounts-columns";
import { parseAccountSearch } from "./account-search";
import { useAccountsPage, useOpenDuplicateCount } from "./accounts-api";
import {
  needsConfirmation,
  useBulkAccountAction,
  type BulkAccountAction,
  type ConfirmedAccountAction,
} from "./accounts-bulk-api";
import { useAccountsTableStore } from "./accounts-table-store";
import { AccountActionConfirm } from "./AccountActionConfirm";
import { AdminButton, AdminButtonLink } from "@/components/admin/AdminButton";
import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { CreateAccountPanel } from "./CreateAccountPanel";
import { QueryGate } from "@/components/admin/QueryGate";

type User = components["schemas"]["UserRead"];

type ActionRequest = { action: BulkAccountAction; ids: string[]; onSuccess?: () => void };

const emptyAccounts: AccountRow[] = [];
const SELECTION_ACTIONS: { action: BulkAccountAction; icon: AdminIconName; danger?: boolean }[] = [
  { action: "resume", icon: "refresh" },
  { action: "mfaReset", icon: "lock" },
  { action: "endSessions", icon: "close", danger: true },
];

export function AccountsScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const { mutate: runBulk, isPending: bulkPending } = useBulkAccountAction();
  const duplicates = useOpenDuplicateCount();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<User | null>(null);

  const searchDraft = useAccountsTableStore((s) => s.searchDraft);
  const applied = useAccountsTableStore((s) => s.applied);
  const pageSize = useAccountsTableStore((s) => s.pageSize);
  const cursors = useAccountsTableStore((s) => s.cursors);
  const sorting = useAccountsTableStore((s) => s.sorting);
  const setSearchDraft = useAccountsTableStore((s) => s.setSearchDraft);
  const apply = useAccountsTableStore((s) => s.apply);
  const setPageSize = useAccountsTableStore((s) => s.setPageSize);
  const setSorting = useAccountsTableStore((s) => s.setSorting);
  const pushCursor = useAccountsTableStore((s) => s.pushCursor);
  const popCursor = useAccountsTableStore((s) => s.popCursor);

  const cursor = cursors[cursors.length - 1] ?? null;
  const page = useAccountsPage(
    applied.kind === "" ? null : applied.kind,
    applied.name,
    applied.identifierKind,
    applied.identifier,
    pageSize,
    cursor,
  );
  const users = page.data?.items ?? emptyAccounts;
  const nextCursor = page.data?.nextCursor ?? null;
  const searching = applied.name !== null || applied.identifier !== null;
  const duplicateCount = duplicates.data;

  const [confirming, setConfirming] = useState<
    (ActionRequest & { action: ConfirmedAccountAction }) | null
  >(null);
  const cancelConfirm = useCallback(() => setConfirming(null), []);

  const runAction = useCallback(
    ({ action, ids, onSuccess }: ActionRequest) => {
      const label = translate(`admin.bulk.${action}`);
      runBulk(
        {
          action,
          ids,
          label,
          messages: {
            done: translate("admin.toast.done", { name: label }),
            failed: translate("admin.toast.failed", { name: label }),
          },
        },
        { onSuccess },
      );
    },
    [runBulk, translate],
  );

  const requestAction = useCallback(
    (request: ActionRequest) => {
      const { action } = request;
      if (needsConfirmation(action)) setConfirming({ ...request, action });
      else runAction(request);
    },
    [runAction],
  );

  const columns = useMemo(
    () =>
      accountsColumns({
        locale,
        translate,
        prefer: applied.identifierKind,
        onAction: (action, user) => requestAction({ action, ids: [user.id] }),
      }),
    [locale, translate, applied.identifierKind, requestAction],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: users,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  const debouncedSearch = useDebouncedValue(searchDraft, SEARCH_DEBOUNCE_MS);
  useEffect(() => {
    apply({
      kind: useAccountsTableStore.getState().applied.kind,
      ...parseAccountSearch(debouncedSearch),
    });
  }, [apply, debouncedSearch]);

  return (
    <AdminPage
      icon="accounts"
      title={translate("admin.accounts")}
      description={translate("admin.accountsSubtitle")}
      gap="gap-4"
    >
      {creating ? (
        <CreateAccountPanel
          onCancel={() => setCreating(false)}
          onCreated={(user) => {
            setCreating(false);
            setCreated(user);
            toast({
              variant: "success",
              title: translate("admin.toast.accountCreated"),
              description: user.name,
            });
          }}
        />
      ) : null}
      {created ? (
        <p role="status" className="text-caption text-admin-soft">
          <Link
            href={`/admin/accounts/${created.id}`}
            className="font-semibold text-primary hover:text-primary-pressed"
          >
            {translate("admin.accountCreated", { name: created.name })}
          </Link>
        </p>
      ) : null}
      <SelectionBar
        table={table}
        exportName="accounts.csv"
        actions={SELECTION_ACTIONS.map(({ action, icon, danger }) => ({
          label: translate(`admin.bulk.${action}`),
          icon,
          danger,
          pending: bulkPending,
          onRun: (rows: AccountRow[]) =>
            requestAction({
              action,
              ids: rows.map((row) => row.id),
              onSuccess: () => table.resetRowSelection(),
            }),
        }))}
      />
      {confirming ? (
        <AccountActionConfirm
          action={confirming.action}
          count={confirming.ids.length}
          onCancel={cancelConfirm}
          onConfirm={() => {
            setConfirming(null);
            runAction(confirming);
          }}
        />
      ) : null}

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="accounts.csv"
          actions={
            <>
              <AdminButtonLink href="/admin/duplicates" tone="quiet" size="toolbar">
                {translate("admin.duplicates")}
                {duplicateCount && duplicateCount.count > 0 ? (
                  <span className="inline-flex min-h-4.5 min-w-4.5 items-center justify-center rounded-full bg-reward-tint px-1 text-tag font-bold text-on-reward-tint">
                    {duplicateCount.hasMore
                      ? translate("admin.countMore", { count: duplicateCount.count })
                      : duplicateCount.count}
                  </span>
                ) : null}
              </AdminButtonLink>
              <AdminButton size="toolbar" onClick={() => setCreating(true)}>
                <AdminIcon name="plus" className="size-3.5" />
                {translate("admin.createAccount")}
              </AdminButton>
            </>
          }
          search={searchDraft}
          onSearch={setSearchDraft}
          searchLabel={translate("admin.searchAccounts")}
          filters={
            <FilterPills
              label={translate("admin.kind")}
              value={applied.kind}
              onChange={(kind) => apply({ ...applied, kind })}
              options={[
                { value: "", label: translate("admin.everyone") },
                { value: "member", label: translate("admin.userKind.member") },
                { value: "staff", label: translate("admin.userKind.staff") },
              ]}
            />
          }
          refreshing={page.isFetching}
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "accounts"] })}
        />

        <QueryGate
          query={page}
          isEmpty={users.length === 0 && cursors.length === 1}
          emptyTitle="admin.emptyAccounts"
          emptyMessage={searching ? "admin.emptyAccountsSearch" : "admin.emptyAccountsBody"}
        >
          <DataTable
            table={table}
            minWidth="min-w-205"
            fetching={page.isFetching && !page.isLoading}
            footer={
              <TablePager
                pageIndex={cursors.length - 1}
                shown={users.length}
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
    </AdminPage>
  );
}
