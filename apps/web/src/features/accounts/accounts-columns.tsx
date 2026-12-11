"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { Avatar } from "@/components/admin/Avatar";

import {
  Badge,
  IconTextCell,
  RowActions,
  selectColumn,
  type BadgeTone,
  type DataTableFeatures,
} from "@/components/ui/data-table";
import { daysUntil, formatDay, formatPhone } from "@/lib/format";

import type { BulkAccountAction } from "./accounts-bulk-api";

export type AccountRow = components["schemas"]["UserRead"];
type IdentifierKind = components["schemas"]["IdentifierKind"];

const SIGN_IN_ORDER = ["phone", "email", "username", "google"] as const;
const kindTone: Record<string, BadgeTone> = { staff: "primary", member: "quiet" };
const identifierIcon = { phone: "phone", email: "mail", username: "user", google: "mail" } as const;
const statusTone: Record<string, BadgeTone> = {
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
  onAction: (action: BulkAccountAction, user: AccountRow, label: string) => void;
}) {
  const { locale, translate, prefer, onAction } = opts;
  return helper.columns([
    selectColumn<AccountRow>({
      all: translate("admin.selectAllRows"),
      row: (user) => translate("admin.selectRow", { name: user.name }),
    }),
    helper.accessor("name", {
      header: translate("admin.name"),
      enableSorting: true,
      cell: (info) => {
        const user = info.row.original;
        const muted = user.status === "closing" || user.status === "closed";
        return (
          <span className="inline-flex items-center gap-3">
            <Avatar name={info.getValue()} size="sm" />
            <Link
              href={`/admin/accounts/${user.id}`}
              className={
                muted ? "text-admin-soft" : "font-semibold text-admin-ink hover:text-primary"
              }
            >
              {info.getValue()}
            </Link>
          </span>
        );
      },
    }),
    helper.display({
      id: "signs_in",
      header: translate("admin.signsInWith"),
      cell: (info) => {
        const identifier = signIn(info.row.original, prefer);
        if (!identifier) return <IconTextCell icon="user" value={null} />;
        return (
          <IconTextCell
            icon={identifierIcon[identifier.kind]}
            value={identifier.kind === "phone" ? formatPhone(identifier.value) : identifier.value}
          />
        );
      },
    }),
    helper.accessor("account_kind", {
      header: translate("admin.kind"),
      enableSorting: false,
      meta: {
        filter: {
          options: [
            { value: "member", label: translate("admin.userKind.member") },
            { value: "staff", label: translate("admin.userKind.staff") },
          ],
        },
      },
      cell: (info) => {
        const kind = info.getValue();
        const known = kind === "member" || kind === "staff";
        return (
          <Badge tone={kindTone[kind] ?? "quiet"} icon="user">
            {known ? translate(`admin.userKind.${kind}`) : kind}
          </Badge>
        );
      },
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: false,
      meta: {
        filter: {
          options: (["active", "paused", "closing", "closed"] as const).map((value) => ({
            value,
            label: translate(`admin.userStatus.${value}`),
          })),
        },
      },
      cell: (info) => {
        const user = info.row.original;
        const days = user.purge_after ? daysUntil(user.purge_after) : null;
        const known =
          user.status === "active" ||
          user.status === "paused" ||
          user.status === "closing" ||
          user.status === "closed";
        return (
          <Badge tone={statusTone[user.status] ?? "quiet"}>
            {user.status === "closing" && days !== null
              ? translate("admin.closingLeft", { days })
              : known
                ? translate(`admin.userStatus.${user.status}`)
                : user.status}
          </Badge>
        );
      },
    }),
    helper.accessor("created_at", {
      id: "created_at",
      header: translate("admin.created"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
    helper.display({
      id: "actions",
      enableHiding: false,
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      cell: (info) => {
        const user = info.row.original;
        const run = (action: BulkAccountAction, key: MessageKey) => ({
          label: translate(key),
          onRun: () => onAction(action, user, translate(key)),
        });
        return (
          <RowActions
            label={translate("admin.rowActions", { name: user.name })}
            actions={[
              {
                label: translate("admin.openAccount"),
                icon: "user",
                href: `/admin/accounts/${user.id}`,
              },
              {
                ...run("resume", "admin.bulk.resume"),
                icon: "refresh",
                disabled: user.status !== "paused",
              },
              { ...run("mfaReset", "admin.bulk.mfaReset"), icon: "lock" },
              { ...run("endSessions", "admin.bulk.endSessions"), icon: "close", danger: true },
            ]}
          />
        );
      },
    }),
  ]);
}
