"use client";

import { toast } from "@/lib/toast";
import type { components } from "@keoshaa/api-client";
import { normaliseIdentifier, normalisePhone } from "@keoshaa/core";
import type { MessageKey } from "@keoshaa/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import {
  DataTable,
  DataTableToolbar,
  TablePager,
  dataTableFeatures,
  SelectionBar,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { FIND_BY, type FindBy } from "./account-schemas";
import { accountsColumns, type AccountRow } from "./accounts-columns";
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
type AccountKind = components["schemas"]["AccountKind"];

type ActionRequest = { action: BulkAccountAction; ids: string[]; onSuccess?: () => void };

const emptyAccounts: AccountRow[] = [];
const SELECTION_ACTIONS: { action: BulkAccountAction; icon: AdminIconName; danger?: boolean }[] = [
  { action: "resume", icon: "refresh" },
  { action: "mfaReset", icon: "lock" },
  { action: "endSessions", icon: "close", danger: true },
];
const identifierError: Record<Exclude<FindBy, "name">, MessageKey> = {
  phone: "admin.invalidPhone",
  email: "admin.invalidEmail",
  username: "admin.invalidUsername",
  google: "admin.identifierRequired",
};

function normalised(findBy: Exclude<FindBy, "name">, raw: string): string | null {
  if (findBy === "google") return raw.trim() || null;
  if (findBy === "phone") return normalisePhone(raw);
  const parsed = normaliseIdentifier(raw);
  return parsed?.kind === findBy ? parsed.value : null;
}

export function AccountsScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const { mutate: runBulk, isPending: bulkPending } = useBulkAccountAction();
  const duplicates = useOpenDuplicateCount();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<User | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  const findBy = useAccountsTableStore((s) => s.findBy);
  const searchDraft = useAccountsTableStore((s) => s.searchDraft);
  const kindDraft = useAccountsTableStore((s) => s.kindDraft);
  const applied = useAccountsTableStore((s) => s.applied);
  const pageSize = useAccountsTableStore((s) => s.pageSize);
  const cursors = useAccountsTableStore((s) => s.cursors);
  const sorting = useAccountsTableStore((s) => s.sorting);
  const setFindBy = useAccountsTableStore((s) => s.setFindBy);
  const setSearchDraft = useAccountsTableStore((s) => s.setSearchDraft);
  const setKindDraft = useAccountsTableStore((s) => s.setKindDraft);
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

  function onSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    const trimmed = searchDraft.trim();
    if (trimmed && findBy !== "name") {
      const identifier = normalised(findBy, trimmed);
      if (!identifier) {
        setError(identifierError[findBy]);
        return;
      }
      setError(null);
      apply({ kind: kindDraft, name: null, identifierKind: findBy, identifier });
      return;
    }
    setError(null);
    apply({
      kind: kindDraft,
      name: findBy === "name" && trimmed ? trimmed : null,
      identifierKind: null,
      identifier: null,
    });
  }

  const control =
    "min-h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-caption text-admin-ink outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15";

  return (
    <AdminPage
      icon="accounts"
      title={translate("admin.accounts")}
      description={translate("admin.accountsSubtitle")}
      gap="gap-4"
      actions={
        <>
          <AdminButtonLink href="/admin/duplicates" tone="quiet">
            {translate("admin.duplicates")}
            {duplicateCount && duplicateCount.count > 0 ? (
              <span className="inline-flex min-h-4.5 min-w-4.5 items-center justify-center rounded-full bg-reward-tint px-1 text-tag font-bold text-on-reward-tint">
                {duplicateCount.hasMore
                  ? translate("admin.countMore", { count: duplicateCount.count })
                  : duplicateCount.count}
              </span>
            ) : null}
          </AdminButtonLink>
          <AdminButton onClick={() => setCreating(true)}>
            <AdminIcon name="plus" className="size-4" />
            {translate("admin.createAccount")}
          </AdminButton>
        </>
      }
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
            className="font-semibold text-primary underline hover:text-primary-pressed"
          >
            {translate("admin.accountCreated", { name: created.name })}
          </Link>
        </p>
      ) : null}
      <DataTableToolbar
        table={table}
        exportName="accounts.csv"
        globalSearch={false}
        refreshing={page.isFetching}
        onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "accounts"] })}
        filters={
          <form
            role="search"
            aria-label={translate("admin.search")}
            className="flex flex-wrap items-start gap-2"
            onSubmit={onSubmit}
          >
            <label>
              <span className="sr-only">{translate("admin.findBy")}</span>
              <select
                value={findBy}
                className={`${control} cursor-pointer`}
                onChange={(event) => {
                  setFindBy(event.target.value as FindBy);
                  setError(null);
                }}
              >
                {FIND_BY.map((item) => (
                  <option key={item} value={item}>
                    {translate(`admin.findByOption.${item}`)}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-1">
              <label className="relative">
                <span className="sr-only">
                  {translate(
                    findBy === "phone" ? "admin.phoneNumber" : `admin.findByOption.${findBy}`,
                  )}
                </span>
                <AdminIcon
                  name="search"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
                />
                <input
                  type="search"
                  value={searchDraft}
                  aria-invalid={error ? true : undefined}
                  placeholder={translate(
                    findBy === "phone" ? "admin.phoneNumber" : `admin.findByOption.${findBy}`,
                  )}
                  className={`${control} w-64 pl-9 placeholder:text-admin-faint ${error ? "border-admin-danger" : ""}`}
                  onChange={(event) => {
                    setSearchDraft(event.target.value);
                    if (error) setError(null);
                  }}
                />
              </label>
              {error ? <p className="text-micro text-admin-danger">{translate(error)}</p> : null}
            </div>
            <label>
              <span className="sr-only">{translate("admin.accountKind")}</span>
              <select
                value={kindDraft}
                className={`${control} cursor-pointer`}
                onChange={(event) => setKindDraft(event.target.value as "" | AccountKind)}
              >
                <option value="">{translate("admin.anyone")}</option>
                <option value="member">{translate("admin.userKind.member")}</option>
                <option value="staff">{translate("admin.userKind.staff")}</option>
              </select>
            </label>
            <AdminButton type="submit" tone="quiet">
              {translate("admin.search")}
            </AdminButton>
          </form>
        }
      />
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
    </AdminPage>
  );
}
