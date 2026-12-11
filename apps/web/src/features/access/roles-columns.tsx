"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { Badge, selectColumn, type DataTableFeatures } from "@/components/ui/data-table";

export type RoleRow = components["schemas"]["RoleRead"];

type AccountKind = components["schemas"]["AccountKind"];

const helper = createColumnHelper<DataTableFeatures, RoleRow>();

const kindKey = {
  member: "admin.userKind.member",
  staff: "admin.userKind.staff",
} as const satisfies Record<AccountKind, MessageKey>;

export function rolesColumns(opts: {
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
}) {
  const { translate } = opts;
  return helper.columns([
    selectColumn<RoleRow>({
      all: translate("admin.selectAllRows"),
      row: (role) => translate("admin.selectRow", { name: role.name }),
    }),
    helper.accessor("name", {
      header: translate("admin.role"),
      enableSorting: true,
      cell: (info) => {
        const role = info.row.original;
        return (
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/roles/${role.id}`}
                className="font-semibold text-admin-ink after:absolute after:inset-0 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                {info.getValue()}
              </Link>
              {role.is_system ? <Badge icon="lock">{translate("admin.builtIn")}</Badge> : null}
            </span>
            {role.description ? (
              <span className="line-clamp-1 text-caption text-admin-soft">{role.description}</span>
            ) : null}
          </div>
        );
      },
    }),
    helper.accessor("scope_kind", {
      id: "scope",
      header: translate("admin.scope"),
      enableSorting: true,
      meta: {
        filter: {
          options: [
            { value: "platform", label: translate("admin.scopePlatform") },
            { value: "organisation", label: translate("admin.scopeOrganisation") },
          ],
        },
      },
      cell: (info) => (
        <Badge tone={info.getValue() === "platform" ? "primary" : "reward"}>
          {translate(
            info.getValue() === "platform" ? "admin.scopePlatform" : "admin.scopeOrganisation",
          )}
        </Badge>
      ),
    }),
    helper.accessor("account_kind", {
      id: "givenTo",
      header: translate("admin.givenTo"),
      enableSorting: true,
      meta: {
        filter: {
          options: [
            { value: "member", label: translate("admin.userKind.member") },
            { value: "staff", label: translate("admin.userKind.staff") },
          ],
        },
      },
      cell: (info) => <Badge icon="user">{translate(kindKey[info.getValue()])}</Badge>,
    }),
    helper.accessor((row) => row.permissions.length, {
      id: "permissions",
      header: translate("admin.permissions"),
      enableSorting: true,
      meta: { muted: true },
    }),
  ]);
}
