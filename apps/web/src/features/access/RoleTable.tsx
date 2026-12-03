"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { rolesColumns, type RoleRow } from "./roles-columns";

const emptyRoles: RoleRow[] = [];
const initialSorting: SortingState = [{ id: "name", desc: false }];

export function RoleTable({ roles }: { roles: RoleRow[] }) {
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
    <DataTable
      table={table}
      minWidth="min-w-160"
      rowClassName={() => "relative cursor-pointer hover:bg-admin-subtle"}
    />
  );
}
