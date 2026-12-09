"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";

import { formatWhen } from "@/lib/format";
import { useAccountName } from "@/features/accounts";

export type SettingChangeRow = components["schemas"]["SettingChangeRead"];

const helper = createColumnHelper<DataTableFeatures, SettingChangeRow>();

function ChangedByCell({
  changedBy,
  systemLabel,
}: {
  changedBy: string | null;
  systemLabel: string;
}) {
  const name = useAccountName(changedBy ?? "", changedBy !== null);
  if (changedBy === null) return systemLabel;
  return name.data ?? changedBy;
}

export function settingHistoryColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey) => string;
}) {
  const { locale, translate } = opts;
  return helper.columns([
    helper.accessor("changed_at", {
      header: translate("admin.changedAt"),
      enableSorting: true,
      sortDescFirst: true,
      cell: (info) => <span className="tabular-nums">{formatWhen(info.getValue(), locale)}</span>,
    }),
    helper.accessor((row) => row.changed_by ?? "", {
      id: "changedBy",
      header: translate("admin.changedBy"),
      enableSorting: false,
      cell: (info) => (
        <ChangedByCell
          changedBy={info.row.original.changed_by}
          systemLabel={translate("admin.systemActor")}
        />
      ),
    }),
    helper.accessor("old_value", {
      header: translate("admin.oldValue"),
      enableSorting: false,
      meta: { align: "right", muted: true },
    }),
    helper.accessor("new_value", {
      header: translate("admin.newValue"),
      enableSorting: false,
      meta: { align: "right" },
      cell: (info) => <span className="font-semibold">{info.getValue()}</span>,
    }),
  ]);
}
