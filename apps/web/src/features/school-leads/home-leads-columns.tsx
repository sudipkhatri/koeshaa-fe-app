"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { formatWait } from "@/lib/format";

export type HomeLeadRow = components["schemas"]["SchoolLeadRead"];

type LeadStatus = components["schemas"]["LeadStatus"];

const helper = createColumnHelper<DataTableFeatures, HomeLeadRow>();

const statusKey = {
  new: "admin.leadStatus.new",
  contacted: "admin.leadStatus.contacted",
  won: "admin.leadStatus.won",
  lost: "admin.leadStatus.lost",
} as const satisfies Record<LeadStatus, MessageKey>;

export function homeLeadsColumns(opts: { locale: Locale; translate: (key: MessageKey) => string }) {
  const { locale, translate } = opts;
  return helper.columns([
    helper.accessor("school_name", {
      header: translate("admin.school"),
      enableSorting: false,
      cell: (info) => (
        <>
          <Link
            className="font-medium text-primary underline hover:text-primary-pressed"
            href={`/admin/school-leads/${info.row.original.id}`}
          >
            {info.getValue()}
          </Link>
          <span className="block text-caption text-admin-soft">
            {info.row.original.contact_name}
          </span>
        </>
      ),
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: false,
      cell: (info) => (
        <StatusPill tone={info.getValue() === "contacted" ? "sky" : "primary"}>
          {translate(statusKey[info.getValue()])}
        </StatusPill>
      ),
    }),
    helper.accessor("created_at", {
      id: "waiting",
      header: translate("admin.waiting"),
      enableSorting: false,
      meta: { align: "right", muted: true },
      cell: (info) => formatWait(info.getValue(), locale),
    }),
  ]);
}
