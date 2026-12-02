"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";
import { AdminButton } from "@/features/admin/admin-ui";
import { formatDay, formatPhone } from "@/features/admin/format";

import type { Identifier } from "./api";

const helper = createColumnHelper<DataTableFeatures, Identifier>();

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

export function methodLabel(method: Identifier): string {
  return method.kind === "phone" ? formatPhone(method.value) : method.value;
}

export function methodColumns(opts: {
  locale: Locale;
  translate: Translate;
  last: boolean;
  onReplace: (method: Identifier) => void;
  onRemove: (method: Identifier) => void;
}) {
  const { locale, translate, last, onReplace, onRemove } = opts;
  return helper.columns([
    helper.accessor("kind", {
      header: translate("account.kind"),
      cell: (info) => (
        <StatusPill tone={info.getValue() === "phone" ? "primary" : "quiet"}>
          {translate(`identifiers.kind.${info.getValue()}`)}
        </StatusPill>
      ),
    }),
    helper.accessor("value", {
      header: translate("account.value"),
      cell: (info) => <span className="font-medium">{methodLabel(info.row.original)}</span>,
    }),
    helper.accessor((row) => row.verified_at ?? "", {
      id: "verified",
      header: translate("account.verified"),
      meta: { muted: true },
      cell: (info) => {
        const method = info.row.original;
        if (method.kind === "username" || method.kind === "google") return "—";
        const at = info.getValue();
        return at ? (
          <span className="text-on-success-tint">{formatDay(at, locale)}</span>
        ) : (
          translate("account.notVerified")
        );
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("account.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => {
        const method = info.row.original;
        const replaceable = method.kind === "phone" || method.kind === "email";
        const label = methodLabel(method);
        return (
          <span className="inline-flex gap-2">
            {replaceable ? (
              <AdminButton
                tone="quiet"
                size="sm"
                aria-label={translate("account.replaceNamed", { value: label })}
                onClick={() => onReplace(method)}
              >
                {translate("account.replace")}
              </AdminButton>
            ) : null}
            <AdminButton
              tone={last ? "quiet" : "dangerQuiet"}
              size="sm"
              disabled={last}
              aria-label={last ? undefined : translate("account.removeNamed", { value: label })}
              onClick={() => onRemove(method)}
            >
              {translate(last ? "account.lastOne" : "account.remove")}
            </AdminButton>
          </span>
        );
      },
    }),
  ]);
}
