"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { ApiTag } from "@/components/admin/ApiNote";
import { daysUntil, formatDay, formatPhone } from "@/lib/format";

export type AccountRow = components["schemas"]["UserRead"];
type IdentifierKind = components["schemas"]["IdentifierKind"];

const SIGN_IN_ORDER = ["phone", "email", "username", "google"] as const;
const kindTone: Record<string, PillTone> = { staff: "primary", member: "quiet" };
const statusTone: Record<string, PillTone> = {
  active: "success",
  paused: "reward",
  closing: "danger",
  closed: "quiet",
};

const helper = createColumnHelper<DataTableFeatures, AccountRow>();

function signIn(user: AccountRow, prefer: IdentifierKind | null) {
  const preferred = prefer ? user.identifiers.find((item) => item.kind === prefer) : undefined;
  return (
    preferred ??
    SIGN_IN_ORDER.map((kind) => user.identifiers.find((item) => item.kind === kind)).find(Boolean)
  );
}

export function accountsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  prefer: IdentifierKind | null;
}) {
  const { locale, translate, prefer } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("admin.name"),
      enableSorting: true,
      cell: (info) => {
        const user = info.row.original;
        const muted = user.status === "closing" || user.status === "closed";
        return (
          <Link
            href={`/admin/accounts/${user.id}`}
            className={
              muted
                ? "text-admin-soft underline"
                : "font-medium text-primary underline hover:text-primary-pressed"
            }
          >
            {info.getValue()}
          </Link>
        );
      },
    }),
    helper.display({
      id: "signs_in",
      header: translate("admin.signsInWith"),
      meta: { muted: true },
      cell: (info) => {
        const identifier = signIn(info.row.original, prefer);
        if (!identifier) return translate("admin.unassigned");
        return (
          <span className={identifier.kind === "phone" ? "tabular-nums" : "text-caption"}>
            {identifier.kind === "phone" ? formatPhone(identifier.value) : identifier.value}
          </span>
        );
      },
    }),
    helper.accessor("account_kind", {
      header: translate("admin.kind"),
      enableSorting: false,
      cell: (info) => {
        const kind = info.getValue();
        const known = kind === "member" || kind === "staff";
        return (
          <StatusPill tone={kindTone[kind] ?? "quiet"}>
            {known ? translate(`admin.userKind.${kind}`) : kind}
          </StatusPill>
        );
      },
    }),
    helper.display({
      id: "capacity",
      header: () => (
        <span className="inline-flex items-center gap-2">
          {translate("admin.capacity")}
          <ApiTag />
        </span>
      ),
      meta: { muted: true },
      cell: () => translate("admin.unassigned"),
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: false,
      cell: (info) => {
        const user = info.row.original;
        const days = user.purge_after ? daysUntil(user.purge_after) : null;
        const known =
          user.status === "active" ||
          user.status === "paused" ||
          user.status === "closing" ||
          user.status === "closed";
        return (
          <StatusPill tone={statusTone[user.status] ?? "quiet"}>
            {user.status === "closing" && days !== null
              ? translate("admin.closingLeft", { days })
              : known
                ? translate(`admin.userStatus.${user.status}`)
                : user.status}
          </StatusPill>
        );
      },
    }),
    helper.accessor("created_at", {
      id: "created_at",
      header: translate("admin.created"),
      enableSorting: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
  ]);
}
