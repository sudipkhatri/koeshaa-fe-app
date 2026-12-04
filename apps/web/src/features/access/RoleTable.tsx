"use client";

import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { rolesColumns, type RoleRow } from "./roles-columns";

const initialSorting: SortingState = [{ id: "name", desc: false }];

/** The roles table instance: columns, sorting, selection and column visibility. */
export function useRolesTable(roles: RoleRow[]) {
  const { translate } = useMessages();
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const columns = useMemo(() => rolesColumns({ translate }), [translate]);
  return useTable({
    features: dataTableFeatures,
    data: roles,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });
}
