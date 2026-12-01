"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";
import { useMessages } from "@/lib/locale";

import { useAdminUser, useEndGuardianship } from "./account-detail-api";
import { AdminButton } from "./admin-ui";
import { formatDay, formatPhone } from "./format";

export type FamilyRow = components["schemas"]["GuardianshipRead"];
type Relationship = components["schemas"]["Relationship"];
type GuardianshipState = components["schemas"]["GuardianshipState"];

const helper = createColumnHelper<DataTableFeatures, FamilyRow>();

const relationshipKey = {
  mother: "admin.relationshipOption.mother",
  father: "admin.relationshipOption.father",
  guardian: "admin.relationshipOption.guardian",
} as const satisfies Record<Relationship, MessageKey>;

const stateKey = {
  pending: "admin.guardianshipState.pending",
  active: "admin.guardianshipState.active",
  removed: "admin.guardianshipState.removed",
} as const satisfies Record<GuardianshipState, MessageKey>;

function ParentLink({ id }: { id: string }) {
  const parent = useAdminUser(id);
  return (
    <Link
      href={`/admin/accounts/${id}`}
      className="font-medium text-primary underline hover:text-primary-pressed"
    >
      {parent.data?.name ?? id}
    </Link>
  );
}

function FamilyEndButton({ userId, row }: { userId: string; row: FamilyRow }) {
  const { translate } = useMessages();
  const end = useEndGuardianship(userId);
  const open = row.state === "active" || row.state === "pending";
  if (!open) return null;
  return (
    <AdminButton
      type="button"
      tone="dangerQuiet"
      size="sm"
      pending={end.isPending && end.variables === row.id}
      onClick={() => void end.mutate(row.id)}
    >
      {translate("admin.endLink")}
    </AdminButton>
  );
}

export function accountFamilyColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  userId: string;
}) {
  const { locale, translate, userId } = opts;
  return helper.columns([
    helper.display({
      id: "parent",
      header: translate("admin.parent"),
      cell: (info) => {
        const row = info.row.original;
        if (row.parent_id) return <ParentLink id={row.parent_id} />;
        return (
          <span className="text-admin-soft tabular-nums">
            {row.invited_phone ? formatPhone(row.invited_phone) : "—"}
          </span>
        );
      },
    }),
    helper.accessor("relationship", {
      header: translate("admin.relationship"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => translate(relationshipKey[info.getValue()]),
    }),
    helper.accessor("state", {
      header: translate("admin.state"),
      enableSorting: true,
      cell: (info) => {
        const row = info.row.original;
        return (
          <StatusPill
            tone={row.state === "active" ? "success" : row.state === "pending" ? "reward" : "quiet"}
          >
            {row.state === "pending" && row.expires_at
              ? translate("admin.pendingExpires", { date: formatDay(row.expires_at, locale) })
              : translate(stateKey[row.state])}
          </StatusPill>
        );
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">{translate("admin.actions")}</span>,
      meta: { align: "right" },
      cell: (info) => <FamilyEndButton userId={userId} row={info.row.original} />,
    }),
  ]);
}
