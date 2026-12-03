"use client";

import type { components } from "@keoshaa/api-client";
import type { Locale, MessageKey } from "@keoshaa/i18n";
import { createColumnHelper } from "@tanstack/react-table";

import { type DataTableFeatures } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/StatusPill";
import { useMessages } from "@/lib/locale";

import { useAdminUser } from "./account-detail-api";
import { formatDay } from "@/lib/format";

export type ConsentRow = components["schemas"]["ConsentRead"];
type ConsentDocument = components["schemas"]["ConsentDocument"];

const helper = createColumnHelper<DataTableFeatures, ConsentRow>();

const documentKey = {
  terms: "admin.pageSlug.terms",
  privacy: "admin.pageSlug.privacy",
} as const satisfies Record<ConsentDocument, MessageKey>;

function GivenBy({ userId, givenBy }: { userId: string; givenBy: string }) {
  const { translate } = useMessages();
  const person = useAdminUser(givenBy);
  const name = person.data?.name ?? givenBy;
  if (givenBy === userId) return name;
  return translate("admin.consentBy", { name });
}

export function accountConsentsColumns(opts: {
  locale: Locale;
  translate: (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;
  userId: string;
}) {
  const { locale, translate, userId } = opts;
  return helper.columns([
    helper.accessor("document", {
      header: translate("admin.document"),
      enableSorting: true,
      cell: (info) => (
        <span className="inline-flex flex-wrap items-center gap-1.5 font-medium">
          {translate(documentKey[info.getValue()])}
          <StatusPill tone={info.row.original.current ? "success" : "reward"}>
            {translate(info.row.original.current ? "admin.current" : "admin.superseded")}
          </StatusPill>
        </span>
      ),
    }),
    helper.accessor("version", {
      header: translate("admin.version"),
      enableSorting: true,
      meta: { muted: true },
      cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
    }),
    helper.accessor("given_by", {
      header: translate("admin.givenBy"),
      enableSorting: false,
      meta: { muted: true },
      cell: (info) => <GivenBy userId={userId} givenBy={info.getValue()} />,
    }),
    helper.accessor("given_at", {
      header: translate("admin.when"),
      enableSorting: true,
      sortDescFirst: true,
      meta: { align: "right", muted: true },
      cell: (info) => formatDay(info.getValue(), locale),
    }),
  ]);
}
