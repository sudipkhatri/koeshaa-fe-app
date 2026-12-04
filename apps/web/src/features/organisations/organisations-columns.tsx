"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures, selectColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";

import { formatDay } from "@/lib/format";
import { organisationStatusLabel, organisationTone } from "./organisation-labels";

export type OrganisationRow = components["schemas"]["OrganisationRead"];

const helper = createColumnHelper<DataTableFeatures, OrganisationRow>();

export function organisationsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey) => string;
}) {
  const { locale, translate } = opts;
  return helper.columns([
    selectColumn<OrganisationRow>({
      all: translate("admin.selectAllRows"),
      one: translate("admin.selectThisRow"),
    }),
    helper.accessor("name", {
      header: translate("admin.name"),
      enableSorting: true,
      cell: (info) => (
        <Link
          href={`/admin/organisations/${info.row.original.id}`}
          className="font-medium text-primary underline hover:text-primary-pressed"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    helper.accessor("kind", {
      header: translate("admin.kind"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => kindLabel(info.getValue(), translate),
    }),
    helper.accessor((row) => row.address?.district ?? "", {
      id: "district",
      header: translate("admin.district"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => info.getValue() || translate("admin.unassigned"),
    }),
    helper.display({
      id: "seats",
      header: translate("admin.seats"),
      meta: { align: "right", muted: true },
      cell: () => translate("admin.unassigned"),
    }),
    helper.accessor("status", {
      header: translate("admin.status"),
      enableSorting: true,
      cell: (info) => (
        <StatusPill tone={organisationTone(info.getValue())}>
          {organisationStatusLabel(info.getValue(), translate)}
        </StatusPill>
      ),
    }),
    helper.accessor("created_at", {
      header: translate("admin.created"),
      enableSorting: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
  ]);
}

function kindLabel(kind: string, translate: (key: MessageKey) => string): string {
  if (kind === "school" || kind === "platform" || kind === "tutor_practice") {
    return translate(`admin.organisationKind.${kind}`);
  }
  return kind;
}
