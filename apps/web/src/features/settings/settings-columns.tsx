"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";

import { formatDay } from "@/lib/format";

export type SettingRow = components["schemas"]["SettingRead"];

const helper = createColumnHelper<DataTableFeatures, SettingRow>();

export function settingsColumns(opts: { locale: Locale; translate: (key: MessageKey) => string }) {
  const { locale, translate } = opts;
  return helper.columns([
    selectColumn<SettingRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("key", {
      header: translate("admin.key"),
      enableSorting: true,
      cell: (info) => (
        <Link
          href={`/admin/settings/${encodeURIComponent(info.getValue())}`}
          className="text-caption font-medium text-primary underline hover:text-primary-pressed"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    helper.accessor("description", {
      header: translate("admin.whatItDoes"),
      enableSorting: false,
      meta: { muted: true },
    }),
    helper.accessor("value", {
      header: translate("admin.value"),
      enableSorting: false,
      meta: { align: "right" },
      cell: (info) => <span className="font-semibold">{info.getValue()}</span>,
    }),
    helper.accessor((row) => (row.updated_at ? Date.parse(row.updated_at) : 0), {
      id: "changed",
      header: translate("admin.settingChanged"),
      enableSorting: true,
      sortDescFirst: true,
      meta: { align: "right", muted: true },
      cell: (info) => {
        const updatedAt = info.row.original.updated_at;
        return updatedAt ? formatDay(updatedAt, locale) : translate("admin.unassigned");
      },
    }),
  ]);
}
