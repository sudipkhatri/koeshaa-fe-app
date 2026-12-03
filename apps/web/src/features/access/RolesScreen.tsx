"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { RoleCreatePanel } from "./RoleCreatePanel";
import { RolePanel } from "./RolePanel";
import { RoleTable } from "./RoleTable";
import { usePermissions, useRoles } from "./rbac-api";
import { ScopeTabs, type ScopeFilter } from "./ScopeTabs";

/** Roles list; `roleId` (from `/admin/roles/[roleId]`) opens that role in the side panel. */
export function RolesScreen({ roleId }: { roleId?: string }) {
  const { translate } = useMessages();
  const router = useRouter();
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

  const open = roleId ? all.find((role) => role.id === roleId) : undefined;
  const missing = roleId !== undefined && roles.isSuccess && open === undefined;

  return (
    <AdminPage
      title={translate("admin.roles")}
      subtitle={translate("admin.rolesSubtitle")}
      actions={
        <AdminButton onClick={() => setCreating(true)}>
          <AdminIcon name="plus" className="size-4" />
          {translate("admin.newRole")}
        </AdminButton>
      }
      gap="gap-4"
    >
      <QueryGate
        query={roles}
        isEmpty={all.length === 0}
        emptyTitle="admin.emptyPlatformRoles"
        emptyMessage="admin.emptyPlatformRolesBody"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ScopeTabs roles={all} value={scope} onChange={setScope} />
          <label className="relative w-full sm:w-72">
            <span className="sr-only">{translate("admin.rolesSearch")}</span>
            <AdminIcon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
            />
            <input
              type="search"
              value={search}
              placeholder={translate("admin.rolesSearch")}
              className="min-h-11 w-full rounded-lg border border-admin-border bg-admin-surface pr-3 pl-9 text-admin-ink placeholder:text-admin-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:min-h-10"
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-admin-border bg-admin-surface px-5 py-8 text-center text-caption text-admin-soft">
            {translate("admin.rolesNoMatch")}
          </p>
        ) : (
          <RoleTable roles={shown} />
        )}
      </QueryGate>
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
