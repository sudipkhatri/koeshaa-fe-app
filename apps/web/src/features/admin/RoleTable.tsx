"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { rolesColumns, type RoleRow } from "./roles-columns";

const emptyRoles: RoleRow[] = [];
const initialSorting: SortingState = [{ id: "name", desc: false }];

export function RoleTable({
  title,
  hint,
  roles,
  empty,
}: {
  title: string;
  hint: string;
  roles: RoleRow[];
  empty: string;
}) {
  const { translate } = useMessages();
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const data = roles.length === 0 ? emptyRoles : roles;

  const columns = useMemo(() => rolesColumns({ translate }), [translate]);

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-body font-semibold">{title}</h2>
        <p className="text-caption text-admin-soft">{hint}</p>
      </div>
      {roles.length === 0 ? (
        <p className="text-caption text-admin-soft">{empty}</p>
      ) : (
        <DataTable table={table} minWidth="min-w-190" />
      )}
    </section>
  );
}
