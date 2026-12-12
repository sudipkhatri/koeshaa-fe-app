"use client";

import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { QueryGate } from "@/components/admin/QueryGate";
import {
  DataTable,
  TablePager,
  type RowChoice,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { RoleCreatePanel } from "./RoleCreatePanel";
import { RolePanel } from "./RolePanel";
import { useRolesTable } from "./RoleTable";
import { rbacKeys, usePermissions, useRoles } from "./rbac-api";
import { ScopeTabs, type ScopeFilter } from "./ScopeTabs";

/** Roles list; `roleId` (from `/admin/roles/[roleId]`) opens that role in the side panel. */
export function RolesScreen({ roleId }: { roleId?: string }) {
  const { translate } = useMessages();
  const router = useRouter();
  const queryClient = useQueryClient();
  const roles = useRoles();
  const permissions = usePermissions();
  const [creating, setCreating] = useState(false);
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [search, setSearch] = useState("");
  const all = useMemo(() => roles.data ?? [], [roles.data]);
  const shown = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return all.filter(
      (role) =>
        (scope === "all" || role.scope_kind === scope) &&
        (!query ||
          role.name.toLocaleLowerCase().includes(query) ||
          role.description.toLocaleLowerCase().includes(query)),
    );
  }, [all, scope, search]);

  const table = useRolesTable(shown);
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [page, setPage] = useState(0);
  const total = table.getRowModel().rows.length;
  const pageCount = Math.ceil(total / pageSize);
  const pageIndex = Math.min(page, Math.max(0, pageCount - 1));
  const offset = pageIndex * pageSize;
  const end = Math.min(offset + pageSize, total);
  const open = roleId ? all.find((role) => role.id === roleId) : undefined;
  const missing = roleId !== undefined && roles.isSuccess && open === undefined;

  return (
    <AdminPage
      icon="roles"
      title={translate("admin.roles")}
      description={translate("admin.rolesSubtitle")}
      gap="gap-4"
    >
      <TableCard>
        <DataTableToolbar
          search={search}
          onSearch={setSearch}
          searchLabel={translate("admin.rolesSearch")}
          filters={<ScopeTabs roles={all} value={scope} onChange={setScope} />}
          table={table}
          exportName="roles.csv"
          actions={
            <AdminButton size="toolbar" onClick={() => setCreating(true)}>
              <AdminIcon name="plus" className="size-3.5" />
              {translate("admin.newRole")}
            </AdminButton>
          }
          refreshing={roles.isFetching}
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: rbacKeys.roles })}
        />

        <QueryGate
          query={roles}
          isEmpty={all.length === 0}
          emptyTitle="admin.emptyPlatformRoles"
          emptyMessage="admin.emptyPlatformRolesBody"
        >
          <SelectionBar table={table} exportName="roles.csv" />
          <DataTable
            table={table}
            minWidth="min-w-190"
            rowClassName={() => "relative cursor-pointer"}
            emptyRow={
              <tr>
                <td colSpan={99} className="px-5 py-10 text-center text-caption text-admin-soft">
                  {translate("admin.rolesNoMatch")}
                </td>
              </tr>
            }
            pageWindow={{ offset, size: pageSize }}
            footer={
              <TablePager
                shown={end - offset}
                pageSize={pageSize}
                pending={false}
                hasPrevious={pageIndex > 0}
                hasNext={end < total}
                pageIndex={pageIndex}
                pageCount={pageCount}
                onPage={setPage}
                onPageSize={(size) => {
                  setPageSize(size);
                  setPage(0);
                }}
                onPrevious={() => setPage(pageIndex - 1)}
                onNext={() => setPage(pageIndex + 1)}
                summary={
                  <p className="text-caption text-admin-soft tabular-nums">
                    {translate("admin.showingRange", {
                      start: String(total === 0 ? 0 : offset + 1),
                      end: String(end),
                      total: String(total),
                    })}
                  </p>
                }
              />
            }
          />
        </QueryGate>
      </TableCard>
      {missing ? (
        <p role="status" className="text-caption text-admin-soft">
          {translate("admin.roleGone")}
        </p>
      ) : null}
      {creating ? (
        <RoleCreatePanel
          onClose={() => setCreating(false)}
          onCreated={(role) => {
            setCreating(false);
            toast({
              variant: "success",
              title: translate("admin.toast.roleCreated"),
              description: role.name,
            });
            router.push(`/admin/roles/${role.id}`);
          }}
        />
      ) : null}
      {open && permissions.data ? (
        <RolePanel
          key={open.id}
          role={open}
          catalog={permissions.data}
          onClose={() => router.push("/admin/roles")}
        />
      ) : null}
    </AdminPage>
  );
}
