"use client";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";

import { useMessages } from "@/lib/locale";

export type AccountSection = "profile" | "security" | "notifications";

const SECTIONS: readonly { id: AccountSection; path: string; label: MessageKey }[] = [
  { id: "profile", path: "", label: "account.profile" },
  { id: "security", path: "/security", label: "account.security" },
  { id: "notifications", path: "/notifications", label: "account.notifications" },
];

/** Links between the three account pages; `base` is the account route in the current shell. */
export function AccountTabs({ base, current }: { base: string; current: AccountSection }) {
  const { translate } = useMessages();
  return (
    <nav aria-label={translate("account.sections")} className="flex gap-5 overflow-x-auto">
      {SECTIONS.map((item) => {
        const selected = item.id === current;
        return (
          <Link
            key={item.id}
            href={`${base}${item.path}`}
            aria-current={selected ? "page" : undefined}
            className={`border-b-2 py-2.5 font-semibold whitespace-nowrap ${selected ? "border-primary text-admin-ink" : "border-transparent text-admin-soft hover:text-admin-ink"}`}
          >
            {translate(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}

export function accountSectionTitle(section: AccountSection): MessageKey {
  return section === "profile" ? "account.myAccount" : `account.${section}`;
}
