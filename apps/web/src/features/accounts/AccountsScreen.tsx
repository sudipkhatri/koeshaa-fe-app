"use client";

import type { components } from "@keoshaa/api-client";
import { normaliseIdentifier, normalisePhone } from "@keoshaa/core";
import type { MessageKey } from "@keoshaa/i18n";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { DataTable, TablePager, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { FIND_BY, type FindBy } from "./account-schemas";
import { accountsColumns, type AccountRow } from "./accounts-columns";
import { useAccountsPage, useOpenDuplicateCount } from "./accounts-api";
import { useAccountsTableStore } from "./accounts-table-store";
import { AdminButton, AdminButtonLink } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { CreateAccountPanel } from "./CreateAccountPanel";
import { QueryGate } from "@/components/admin/QueryGate";

type User = components["schemas"]["UserRead"];
type AccountKind = components["schemas"]["AccountKind"];

const CREATE_ID = "create-account";
const emptyAccounts: AccountRow[] = [];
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

  const columns = useMemo(
    () =>
      accountsColumns({
        locale,
        translate,
        prefer: applied.identifierKind,
      }),
    [locale, translate, applied.identifierKind],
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

  return (
    <AdminPage
      title={translate("admin.accounts")}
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
          <AdminButton
            aria-expanded={creating}
            aria-controls={creating ? CREATE_ID : undefined}
            onClick={() => setCreating((open) => !open)}
          >
            {translate("admin.createAccount")}
          </AdminButton>
        </>
      }
    >
      {creating ? (
        <CreateAccountPanel
          id={CREATE_ID}
          onCancel={() => setCreating(false)}
          onCreated={(user) => {
            setCreating(false);
            setCreated(user);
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
      <div className="flex gap-3 rounded-xl bg-primary-tint px-4 py-3.5 text-admin-on-tint">
        <AdminIcon name="info" className="mt-px size-5 shrink-0" />
        <p>{translate("admin.accountSearchHow")}</p>
      </div>
      <form className="flex flex-wrap items-start gap-3" onSubmit={onSubmit}>
        <div className="w-full sm:w-47.5">
          <ChoiceField
            label={translate("admin.findBy")}
            value={findBy}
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
          </ChoiceField>
        </div>
        <AdminTextInput
          className="grow basis-65"
          type="search"
          label={translate(
            findBy === "phone" ? "admin.phoneNumber" : `admin.findByOption.${findBy}`,
          )}
          value={searchDraft}
          error={error ? translate(error) : undefined}
          onChange={(event) => {
            setSearchDraft(event.target.value);
            if (error) setError(null);
          }}
        />
        <div className="w-full sm:w-45">
          <ChoiceField
            label={translate("admin.accountKind")}
            value={kindDraft}
            onChange={(event) => setKindDraft(event.target.value as "" | AccountKind)}
          >
            <option value="">{translate("admin.anyone")}</option>
            <option value="member">{translate("admin.userKind.member")}</option>
            <option value="staff">{translate("admin.userKind.staff")}</option>
          </ChoiceField>
        </div>
        <div className="flex flex-col gap-1.5">
          <span
            aria-hidden
            className="text-micro font-semibold tracking-widest text-transparent uppercase select-none"
          >
            {translate("admin.search")}
          </span>
          <AdminButton type="submit" size="lg">
            {translate("admin.search")}
          </AdminButton>
        </div>
      </form>
      <QueryGate
        query={page}
        isEmpty={users.length === 0 && cursors.length === 1}
        emptyTitle="admin.emptyAccounts"
        emptyMessage={searching ? "admin.emptyAccountsSearch" : "admin.emptyAccountsBody"}
      >
        <DataTable
          table={table}
          minWidth="min-w-235"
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
      <p className="text-caption text-admin-soft">
        {translate("admin.capacityNote")}{" "}
        <strong className="font-semibold text-admin-ink">{translate("admin.kind")}</strong>{" "}
        {translate("admin.capacityNoteStored")}
      </p>
    </AdminPage>
  );
}
