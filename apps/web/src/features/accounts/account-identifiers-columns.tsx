"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { AdminButton } from "@/components/admin/AdminButton";
import { formatDay, formatPhone } from "@/lib/format";

export type IdentifierRow = components["schemas"]["IdentifierRead"];
type IdentifierKind = components["schemas"]["IdentifierKind"];

const helper = createColumnHelper<DataTableFeatures, IdentifierRow>();

const kindTone = {
  phone: "primary",
  email: "sky",
  username: "quiet",
  google: "quiet",
} as const satisfies Record<IdentifierKind, PillTone>;

const kindKey = {
  phone: "admin.findByOption.phone",
  email: "admin.findByOption.email",
  username: "admin.findByOption.username",
  google: "admin.findByOption.google",
} as const satisfies Record<IdentifierKind, MessageKey>;

export function accountIdentifiersColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey) => string;
  last: boolean;
  removingId: string | null;
  onRemove: (id: string) => void;
}) {
  const { locale, translate, last, removingId, onRemove } = opts;
  return helper.columns([
    helper.accessor("kind", {
      header: translate("admin.kind"),
      enableSorting: true,
      cell: (info) => (
        <StatusPill tone={kindTone[info.getValue()]}>
          {translate(kindKey[info.getValue()])}
        </StatusPill>
      ),
    }),
    helper.accessor("value", {
      header: translate("admin.value"),
      enableSorting: true,
      cell: (info) => {
        const kind = info.row.original.kind;
        return (
          <span
            className={kind === "phone" ? "font-medium tabular-nums" : "text-caption font-medium"}
          >
            {kind === "phone" ? formatPhone(info.getValue()) : info.getValue()}
          </span>
        );
      },
    }),
    helper.accessor((row) => row.verified_at ?? "", {
      id: "verified",
      header: translate("admin.verified"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) =>
        info.getValue() ? (
          <span className="text-on-success-tint">{formatDay(info.getValue(), locale)}</span>
        ) : (
          "—"
        ),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <AdminButton
          type="button"
          tone={last ? "quiet" : "dangerQuiet"}
          size="sm"
          disabled={last}
          pending={removingId === info.row.original.id}
          onClick={() => onRemove(info.row.original.id)}
        >
          {translate(last ? "admin.lastOne" : "admin.remove")}
        </AdminButton>
      ),
    }),
  ]);
}
