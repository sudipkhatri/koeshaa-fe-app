"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { formatTime } from "@/lib/format";

export type DeliveryRow = components["schemas"]["DeliveryRead"];
type DeliveryStatus = components["schemas"]["DeliveryStatus"];
type Channel = components["schemas"]["Channel"];

const STATUSES: readonly DeliveryStatus[] = [
  "pending",
  "sending",
  "retry",
  "sent",
  "failed",
  "skipped",
];
const CHANNELS: readonly Channel[] = ["in_app", "email", "sms", "webhook"];

const statusTone: Record<string, PillTone> = {
  failed: "danger",
  sent: "success",
  retry: "reward",
  sending: "primary",
  pending: "quiet",
  skipped: "quiet",
};

const channelTone: Record<string, PillTone> = {
  email: "sky",
  webhook: "primary",
  sms: "quiet",
  in_app: "quiet",
};

const statusKey = {
  pending: "admin.deliveryStatus.pending",
  sending: "admin.deliveryStatus.sending",
  retry: "admin.deliveryStatus.retry",
  sent: "admin.deliveryStatus.sent",
  failed: "admin.deliveryStatus.failed",
  skipped: "admin.deliveryStatus.skipped",
} as const satisfies Record<DeliveryStatus, MessageKey>;

const channelKey = {
  in_app: "admin.deliveryChannel.in_app",
  email: "admin.deliveryChannel.email",
  sms: "admin.deliveryChannel.sms",
  webhook: "admin.deliveryChannel.webhook",
} as const satisfies Record<Channel, MessageKey>;

const helper = createColumnHelper<DataTableFeatures, DeliveryRow>();

function knownStatus(status: string): status is DeliveryStatus {
  return STATUSES.some((item) => item === status);
}

function knownChannel(channel: string): channel is Channel {
  return CHANNELS.some((item) => item === channel);
}

export function deliveriesColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
}) {
  const { locale, translate } = opts;
  return helper.columns([
    selectColumn<DeliveryRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("kind", {
      header: translate("admin.kind"),
      enableSorting: true,
      cell: (info) => <span className="text-caption">{info.getValue()}</span>,
    }),
    helper.accessor("channel", {
      header: translate("admin.channel"),
      enableSorting: true,
      cell: (info) => {
        const channel = info.getValue();
        return (
          <StatusPill tone={channelTone[channel] ?? "quiet"}>
            {knownChannel(channel) ? translate(channelKey[channel]) : channel}
          </StatusPill>
        );
      },
    }),
    helper.accessor((row) => row.address ?? "", {
      id: "address",
      header: translate("admin.address"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => (
        <span className="tabular-nums">{info.getValue() || translate("admin.unassigned")}</span>
      ),
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: true,
      cell: (info) => {
        const status = info.getValue();
        return (
          <StatusPill tone={statusTone[status] ?? "quiet"}>
            {knownStatus(status) ? translate(statusKey[status]) : status}
          </StatusPill>
        );
      },
    }),
    helper.accessor("attempts", {
      header: translate("admin.tries"),
      enableSorting: true,
      meta: { align: "right" },
    }),
    helper.accessor((row) => row.last_error ?? "", {
      id: "last_error",
      header: translate("admin.lastError"),
      enableSorting: false,
      cell: (info) => {
        const failed = info.row.original.status === "failed";
        return (
          <span
            className={failed ? "text-caption text-admin-danger" : "text-caption text-admin-soft"}
          >
            {info.getValue() || translate("admin.unassigned")}
          </span>
        );
      },
    }),
    helper.accessor("updated_at", {
      header: translate("admin.changedAt"),
      enableSorting: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatTime(info.getValue(), locale),
    }),
  ]);
}

export { CHANNELS, STATUSES };
