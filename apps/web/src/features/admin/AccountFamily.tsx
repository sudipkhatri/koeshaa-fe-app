"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { useGuardianships } from "./account-detail-api";
import { accountFamilyColumns, type FamilyRow } from "./account-family-columns";
import { QueryGate } from "./QueryGate";

const emptyFamily: FamilyRow[] = [];

export function AccountFamily({ userId }: { userId: string }) {
  const { locale, translate } = useMessages();
  const links = useGuardianships(userId);
  const rows = links.data ?? emptyFamily;
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo(
    () => accountFamilyColumns({ locale, translate, userId }),
    [locale, translate, userId],
  );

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
      <div className="border-b border-admin-rule px-6 py-4">
        <h2 className="text-body font-semibold">{translate("admin.family")}</h2>
        <p className="text-caption text-admin-soft">{translate("admin.familyNote")}</p>
      </div>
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
