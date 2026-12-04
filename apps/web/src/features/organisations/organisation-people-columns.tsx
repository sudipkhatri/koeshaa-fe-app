"use client";

import type { MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { formatDay } from "@/lib/format";
import { useRemoveMember, type Member } from "./organisations-api";

export type OrganisationMemberRow = Member;

const helper = createColumnHelper<DataTableFeatures, OrganisationMemberRow>();

const roleKey = {
  school_admin: "admin.memberRole.school_admin",
  school_staff: "admin.memberRole.school_staff",
} as const satisfies Record<"school_admin" | "school_staff", MessageKey>;

function roleLabel(role: string, translate: (key: MessageKey) => string): string {
  if (role === "school_admin" || role === "school_staff") {
    return translate(roleKey[role]);
  }
  return role;
}

function MemberNameCell({ organisationId, member }: { organisationId: string; member: Member }) {
  const { locale, translate } = useMessages();
  const remove = useRemoveMember(organisationId);
  return (
    <span className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-medium">{member.name}</span>
      <AdminButton
        tone="quiet"
        size="sm"
        pending={remove.isPending}
        onClick={() => remove.mutate(member.user_id)}
      >
        {translate("admin.remove")}
      </AdminButton>
      {remove.error ? (
        <p role="alert" className="basis-full text-micro text-admin-danger">
          {errorMessage(remove.error, translate, (seconds) => formatRetryTime(seconds, locale))}
        </p>
      ) : null}
    </span>
  );
}

export function organisationPeopleColumns(opts: {
  locale: "en" | "ne";
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  organisationId: string;
}) {
  const { locale, translate, organisationId } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("admin.name"),
      enableSorting: true,
      cell: (info) => <MemberNameCell organisationId={organisationId} member={info.row.original} />,
    }),
    helper.accessor((row) => row.roles.join(","), {
      id: "role",
      header: translate("admin.role"),
      enableSorting: true,
      cell: (info) => (
        <span className="flex flex-wrap gap-1">
          {info.row.original.roles.map((role) => (
            <StatusPill key={role} tone={role === "school_admin" ? "primary" : "quiet"}>
              {roleLabel(role, translate)}
            </StatusPill>
          ))}
        </span>
      ),
    }),
    helper.accessor((row) => row.title ?? "", {
      id: "title",
      header: translate("admin.titleLabel"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => info.getValue() || translate("admin.unassigned"),
    }),
    helper.accessor("joined_at", {
      header: translate("admin.joined"),
      enableSorting: true,
      sortDescFirst: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
  ]);
}
