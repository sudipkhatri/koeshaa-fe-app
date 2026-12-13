"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { formatDay } from "@/lib/format";

import { StreamActions, type StreamRow } from "./StreamActions";

const helper = createColumnHelper<DataTableFeatures, StreamRow>();

export function streamsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  onEdit: (streamId: string) => void;
}) {
  const { locale, translate, onEdit } = opts;
  return helper.columns([
    selectColumn<StreamRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("name", {
      header: translate("admin.stream"),
      enableSorting: true,
      cell: (info) => {
        const stream = info.row.original;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{info.getValue()}</span>
            {stream.retired_at ? (
              <span className="text-caption text-admin-soft">
                {translate("admin.retiredOn", { date: formatDay(stream.retired_at, locale) })}
              </span>
            ) : null}
          </div>
        );
      },
    }),
    helper.accessor("code", {
      header: translate("admin.code"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => <span className="text-caption text-admin-soft">{info.getValue()}</span>,
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => (
        <StreamActions stream={info.row.original} onEdit={() => onEdit(info.row.original.id)} />
      ),
    }),
  ]);
}
