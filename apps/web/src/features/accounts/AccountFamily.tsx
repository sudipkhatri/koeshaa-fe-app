"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { useGuardianships } from "./account-detail-api";
import { accountFamilyColumns, type FamilyRow } from "./account-family-columns";
import { AdminButton } from "@/components/admin/AdminButton";
import { LinkParentForm } from "./LinkParentForm";
import { QueryGate } from "@/components/admin/QueryGate";

const emptyFamily: FamilyRow[] = [];

export function AccountFamily({ userId }: { userId: string }) {
  const { locale, translate } = useMessages();
  const links = useGuardianships(userId);
  const rows = links.data ?? emptyFamily;
  const [sorting, setSorting] = useState<SortingState>([]);
  const [linking, setLinking] = useState(false);

  const columns = useMemo(() => accountFamilyColumns({ locale, translate }), [locale, translate]);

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
    <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-4">
        <span className="min-w-0 grow">
          <h2 className="text-body font-semibold">{translate("admin.family")}</h2>
          <p className="text-caption text-admin-soft">{translate("admin.familyNote")}</p>
        </span>
        {linking ? null : (
          <AdminButton tone="quiet" size="sm" onClick={() => setLinking(true)}>
            {translate("admin.linkParent")}
          </AdminButton>
        )}
      </div>
      {linking ? <LinkParentForm userId={userId} onDone={() => setLinking(false)} /> : null}
      <QueryGate
        query={links}
        isEmpty={rows.length === 0}
        emptyTitle="admin.emptyFamily"
        emptyMessage="admin.emptyFamilyBody"
        inset
      >
        <DataTable
          table={table}
          bare
          roomy
          minWidth="min-w-160"
          fetching={links.isFetching && !links.isLoading}
        />
      </QueryGate>
    </section>
  );
}
