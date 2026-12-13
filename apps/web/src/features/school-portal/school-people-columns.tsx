"use client";

import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { formatDay } from "@/lib/format";

import { canDoLabel, useMe, useRemoveMember, type Member } from "./school-api";
import { ApiTag, SchoolButton } from "./school-ui";

type SchoolMemberRow = Member;

const helper = createColumnHelper<DataTableFeatures, SchoolMemberRow>();

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?"
  );
}

function MemberNameCell({ member }: { member: Member }) {
  const { translate } = useMessages();
  const me = useMe();
  const isYou = me.data?.user.id === member.user_id;
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-7.5 place-items-center rounded-full bg-primary-tint text-tag font-semibold text-admin-on-tint"
      >
        {initials(member.name)}
      </span>
      <span className="font-semibold">{member.name}</span>
      {isYou ? (
        <span className="rounded-full bg-primary-tint px-2 py-px text-tag font-semibold text-admin-on-tint">
          {translate("school.you")}
        </span>
      ) : null}
    </span>
  );
}

function MemberRemoveCell({
  organisationId,
  member,
  onRemoved,
}: {
  organisationId: string;
  member: Member;
  onRemoved: () => void;
}) {
  const { locale, translate } = useMessages();
  const me = useMe();
  const remove = useRemoveMember(organisationId);
  const isYou = me.data?.user.id === member.user_id;

  return (
    <div className="flex flex-col items-end gap-1">
      {isYou ? (
        <span className="text-caption text-admin-soft">—</span>
      ) : (
        <SchoolButton
          tone="danger"
          size="sm"
          pending={remove.isPending}
          onClick={() => void remove.mutateAsync(member.user_id).then(onRemoved, () => undefined)}
        >
          {translate("school.remove")}
        </SchoolButton>
      )}
      {remove.isError ? (
        <p role="alert" className="text-micro text-admin-danger">
          {errorMessage(remove.error, translate, (seconds) => formatRetryTime(seconds, locale))}
        </p>
      ) : null}
    </div>
  );
}

export function schoolPeopleColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  organisationId: string;
  canRemove: boolean;
  onRemoved: () => void;
}) {
  const { locale, translate, organisationId, canRemove, onRemoved } = opts;
  return helper.columns([
    helper.accessor("name", {
      header: translate("school.name"),
      enableSorting: true,
      cell: (info) => <MemberNameCell member={info.row.original} />,
    }),
    helper.accessor((row) => row.title ?? "", {
      id: "title",
      header: translate("school.titleLabel"),
      enableSorting: true,
      cell: (info) => (
        <span className="text-caption">{info.getValue() || translate("school.notSet")}</span>
      ),
    }),
    helper.accessor((row) => canDoLabel(row.roles), {
      id: "canDo",
      header: () => (
        <span className="inline-flex items-center gap-1.5">
          {translate("school.canDo")}
          <ApiTag />
        </span>
      ),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => {
        const canDo = info.getValue();
        const text =
          canDo === "everything"
            ? translate("school.canDoEverything")
            : canDo === "readOnly"
              ? translate("school.canDoReadOnly")
              : info.row.original.roles.join(", ");
        return <span className="text-caption text-admin-soft">{text}</span>;
      },
    }),
    helper.accessor("joined_at", {
      id: "since",
      header: translate("school.since"),
      enableSorting: true,
      sortDescFirst: true,
      cell: (info) => (
        <span className="text-caption tabular-nums">{formatDay(info.getValue(), locale)}</span>
      ),
    }),
    ...(canRemove
      ? [
          helper.display({
            id: "actions",
            header: () => <span className="sr-only">{translate("school.remove")}</span>,
            meta: { align: "right" },
            cell: (info) => (
              <MemberRemoveCell
                organisationId={organisationId}
                member={info.row.original}
                onRemoved={onRemoved}
              />
            ),
          }),
        ]
      : []),
  ]);
}
