"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { ApiTag } from "@/components/admin/ApiNote";

export type RoleRow = components["schemas"]["RoleRead"];

type AccountKind = components["schemas"]["AccountKind"];

const helper = createColumnHelper<DataTableFeatures, RoleRow>();

const kindKey = {
  member: "admin.userKind.member",
  staff: "admin.userKind.staff",
} as const satisfies Record<AccountKind, MessageKey>;

export function rolesColumns(opts: { translate: (key: MessageKey) => string }) {
  const { translate } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("admin.role"),
      enableSorting: true,
      cell: (info) => {
        const role = info.row.original;
        return (
          <>
            <Link
              href={`/admin/roles/${role.id}`}
              className="font-semibold text-primary hover:text-primary-pressed"
            >
              {info.getValue()}
            </Link>
            {role.is_system ? (
              <StatusPill tone="sky">{translate("admin.builtIn")}</StatusPill>
            ) : null}
            {role.description ? (
              <p className="text-caption text-admin-soft">{role.description}</p>
            ) : null}
          </>
        );
      },
    }),
    helper.accessor("account_kind", {
      id: "givenTo",
      header: translate("admin.givenTo"),
      enableSorting: true,
      cell: (info) => translate(kindKey[info.getValue()]),
    }),
    helper.accessor((row) => row.permissions.length, {
      id: "permissions",
      header: translate("admin.permissions"),
      enableSorting: true,
      meta: { align: "right" },
    }),
    helper.display({
      id: "people",
      header: () => (
        <span className="inline-flex items-center gap-1.5">
          {translate("admin.people")}
          <ApiTag />
        </span>
      ),
      cell: () => "—",
    }),
    helper.display({
      id: "actions",
      header: translate("admin.actions"),
      cell: (info) => {
        const role = info.row.original;
        return (
          <Link
            href={`/admin/roles/${role.id}`}
            className="text-caption font-semibold text-primary hover:text-primary-pressed"
          >
            {translate(role.is_system ? "admin.viewRole" : "admin.editRole")}
          </Link>
        );
      },
    }),
  ]);
}
