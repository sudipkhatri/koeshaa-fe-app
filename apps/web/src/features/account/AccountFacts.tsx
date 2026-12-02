"use client";

import type { ReactNode } from "react";

import { formatDay } from "@/features/admin/format";
import { useMessages } from "@/lib/locale";

import type { Me } from "./api";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-admin-rule py-2.5 last:border-b-0">
      <dt className="text-admin-soft">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-all">{children}</dd>
    </div>
  );
}

export function AccountFacts({ me }: { me: Me }) {
  const { locale, translate } = useMessages();
  const { user } = me;
  const staff = user.account_kind === "staff";
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-admin-border bg-admin-surface px-6 py-5">
        <h2 className="text-body font-semibold">{translate("account.factsTitle")}</h2>
        <dl className="mt-2 flex flex-col">
          <Fact label={translate("account.kind")}>
            {translate(`admin.userKind.${user.account_kind}`)}
          </Fact>
          <Fact label={translate("account.status")}>
            {translate(`admin.userStatus.${user.status}`)}
          </Fact>
          <Fact label={translate("account.createdBy")}>{user.source}</Fact>
          <Fact label={translate("account.created")}>{formatDay(user.created_at, locale)}</Fact>
          <Fact label={translate("account.authenticator")}>
            {translate(me.mfa_enabled ? "account.on" : "account.off")}
          </Fact>
          <Fact label={translate("account.accountId")}>
            <span className="font-mono text-caption">{user.id}</span>
          </Fact>
        </dl>
      </section>
      {staff ? (
        <section className="rounded-xl border border-admin-border bg-admin-surface px-6 py-5">
          <h2 className="text-body font-semibold">{translate("account.cannotTitle")}</h2>
          <ul className="mt-2.5 flex list-disc flex-col gap-1.5 pl-5 text-admin-soft">
            <li>{translate("account.cannotMfa")}</li>
            <li>{translate("account.cannotDob")}</li>
            <li>{translate("account.cannotLast")}</li>
          </ul>
        </section>
      ) : null}
    </div>
  );
}
