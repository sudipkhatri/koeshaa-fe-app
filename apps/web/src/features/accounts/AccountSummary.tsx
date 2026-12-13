"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";

import { formatDay } from "@/lib/format";
import { useMessages } from "@/lib/locale";

type User = components["schemas"]["UserRead"];

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-admin-page px-4 py-3">
      <dt className="text-caption text-admin-soft">{label}</dt>
      <dd className="truncate font-semibold">{value}</dd>
    </div>
  );
}

/** Key facts about one account at a glance, above its editable sections. */
export function AccountSummary({ user }: { user: User }) {
  const { locale, translate } = useMessages();
  const yesNo = (value: boolean | null | undefined) =>
    value == null ? "—" : translate(value ? "admin.factYes" : "admin.factNo");
  const language: MessageKey | null =
    user.locale === "en" ? "auth.english" : user.locale === "ne" ? "auth.nepali" : null;
  return (
    <section
      aria-label={translate("admin.accountSummary")}
      className="rounded-2xl bg-admin-surface p-4 shadow-soft"
    >
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Fact label={translate("admin.joined")} value={formatDay(user.created_at, locale)} />
        <Fact
          label={translate("admin.language")}
          value={language ? translate(language) : user.locale}
        />
        <Fact label={translate("admin.factUnder13")} value={yesNo(user.under_13)} />
        <Fact label={translate("admin.factSignInCheck")} value={yesNo(user.mfa_required)} />
        <Fact label={translate("admin.factNewPassword")} value={yesNo(user.must_change_password)} />
        <Fact label={translate("admin.factSignIns")} value={String(user.identifiers.length)} />
      </dl>
    </section>
  );
}
