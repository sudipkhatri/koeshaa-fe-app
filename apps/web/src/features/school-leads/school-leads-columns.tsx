"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";

import { formatDay, formatPhone } from "@/lib/format";

export type SchoolLeadRow = components["schemas"]["SchoolLeadRead"];

type LeadStatus = components["schemas"]["LeadStatus"];

export function leadTone(status: LeadStatus): PillTone {
  if (status === "contacted") return "sky";
  if (status === "won") return "success";
  if (status === "lost") return "quiet";
  return "primary";
}

const helper = createColumnHelper<DataTableFeatures, SchoolLeadRow>();

const statusKey = {
  new: "admin.leadStatus.new",
  contacted: "admin.leadStatus.contacted",
  won: "admin.leadStatus.won",
  lost: "admin.leadStatus.lost",
} as const satisfies Record<LeadStatus, MessageKey>;

export function schoolLeadsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey) => string;
}) {
  const { locale, translate } = opts;
  return helper.columns([
    selectColumn<SchoolLeadRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("school_name", {
      header: translate("admin.school"),
      enableSorting: true,
      cell: (info) => (
        <Link
          href={`/admin/school-leads/${info.row.original.id}`}
          className="font-medium text-primary underline hover:text-primary-pressed"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    helper.accessor("contact_name", {
      header: translate("admin.contact"),
      enableSorting: false,
    }),
    helper.accessor("phone", {
      header: translate("admin.phone"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => <span className="tabular-nums">{formatPhone(info.getValue())}</span>,
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: true,
      cell: (info) => (
        <StatusPill tone={leadTone(info.getValue())}>
          {translate(statusKey[info.getValue()])}
        </StatusPill>
      ),
    }),
    helper.accessor((row) => row.assigned_name ?? "", {
      id: "assigned_name",
      header: translate("admin.assignedTo"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => info.getValue() || translate("admin.unassigned"),
    }),
    helper.accessor("created_at", {
      header: translate("admin.created"),
      enableSorting: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
  ]);
}
