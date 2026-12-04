"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { WebhookActiveToggle, WebhookRemoveButton } from "./WebhookActions";

export type WebhookRow = components["schemas"]["WebhookRead"];

const formatTone: Record<string, PillTone> = {
  slack: "sky",
  teams: "primary",
  generic: "quiet",
};

const helper = createColumnHelper<DataTableFeatures, WebhookRow>();

function formatKey(format: string): MessageKey | null {
  if (format === "generic" || format === "slack" || format === "teams") {
    return `admin.webhookFormat.${format}`;
  }
  return null;
}

function shownUrl(url: string): string {
  try {
    return `${new URL(url).host}/•••`;
  } catch {
    return url;
  }
}

export function webhooksColumns(opts: { translate: (key: MessageKey) => string }) {
  const { translate } = opts;
  return helper.columns([
    selectColumn<WebhookRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("name", {
      header: translate("admin.name"),
      enableSorting: true,
      cell: (info) => <span className="font-medium">{info.getValue()}</span>,
    }),
    helper.accessor("url", {
      header: translate("admin.url"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => <span className="text-caption break-all">{shownUrl(info.getValue())}</span>,
    }),
    helper.accessor("format", {
      header: translate("admin.format"),
      enableSorting: true,
      cell: (info) => {
        const label = formatKey(info.getValue());
        return (
          <StatusPill tone={formatTone[info.getValue()] ?? "quiet"}>
            {label ? translate(label) : info.getValue()}
          </StatusPill>
        );
      },
    }),
    helper.accessor((row) => row.events.join(", "), {
      id: "events",
      header: translate("admin.events"),
      enableSorting: false,
      meta: { muted: true },
    }),
    helper.accessor((row) => (row.active ? "0" : "1"), {
      id: "state",
      header: translate("admin.state"),
      enableSorting: true,
      cell: (info) => <WebhookActiveToggle webhook={info.row.original} />,
    }),
    helper.display({
      id: "remove",
      header: () => <span className="sr-only">{translate("admin.remove")}</span>,
      meta: { align: "right" },
      cell: (info) => <WebhookRemoveButton webhook={info.row.original} />,
    }),
  ]);
}
