"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";
import { AdminButton } from "@/features/admin/admin-ui";
import { formatDay, formatWhen } from "@/features/admin/format";

import type { Device } from "./security-api";

const helper = createColumnHelper<DataTableFeatures, Device>();

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

export function deviceColumns(opts: {
  locale: Locale;
  translate: Translate;
  signingOutId: string | null;
  onSignOut: (device: Device) => void;
}) {
  const { locale, translate, signingOutId, onSignOut } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("account.device"),
      cell: (info) => (
        <span className="inline-flex flex-wrap items-center gap-2 font-medium">
          {info.getValue()}
          {info.row.original.current ? (
            <StatusPill tone="primary">{translate("account.thisDevice")}</StatusPill>
          ) : null}
        </span>
      ),
    }),
    helper.accessor("first_seen_at", {
      header: translate("account.firstSeen"),
      meta: { muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
    helper.accessor("last_seen_at", {
      header: translate("account.lastSeen"),
      meta: { muted: true },
      cell: (info) =>
        info.row.original.current ? translate("account.now") : formatWhen(info.getValue(), locale),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("account.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => {
        const device = info.row.original;
        if (device.current) {
          return (
            <span className="text-caption text-admin-soft">{translate("account.useSignOut")}</span>
          );
        }
        return (
          <AdminButton
            tone="quiet"
            size="sm"
            pending={signingOutId === device.id}
            aria-label={translate("account.signOutDeviceNamed", { device: device.name })}
            onClick={() => onSignOut(device)}
          >
            {translate("account.signOutDevice")}
          </AdminButton>
        );
      },
    }),
  ]);
}
