"use client";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";
import type { Ref } from "react";

import { LocaleSwitch } from "@/components/ui/LocaleSwitch";
import { useMessages } from "@/lib/locale";

import { useMe } from "./api";
import { useUnreadCount } from "./notifications-api";

const itemClass =
  "flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-small font-semibold text-admin-ink hover:bg-admin-page focus-visible:outline-2 focus-visible:outline-primary md:min-h-9";

const LINKS: readonly { path: string; label: MessageKey }[] = [
  { path: "", label: "account.myAccount" },
  { path: "/security", label: "account.security" },
  { path: "/notifications", label: "account.notifications" },
];

/** Who is signed in, links to the account pages and the language switch, for an account menu. */
export function AccountMenuItems({
  base,
  firstItemRef,
  onNavigate,
}: {
  base: string;
  firstItemRef?: Ref<HTMLAnchorElement>;
  onNavigate: () => void;
}) {
  const { translate } = useMessages();
  const me = useMe();
  const unread = useUnreadCount().data ?? 0;
  const user = me.data?.user;
  const email = user?.identifiers.find((item) => item.kind === "email")?.value;
  const type = me.data?.account_type;

  return (
    <>
      {user ? (
        <div className="flex flex-col gap-0.5 border-b border-admin-rule px-3 pt-2 pb-2.5">
          <span className="truncate text-small font-semibold">{user.name}</span>
          {email ? <span className="truncate text-caption text-admin-soft">{email}</span> : null}
          {type ? (
            <span className="text-micro text-admin-soft">
              {translate(`account.accountType.${type}`)}
            </span>
          ) : null}
        </div>
      ) : null}
      {LINKS.map((item, index) => (
        <Link
          key={item.path}
          ref={index === 0 ? firstItemRef : undefined}
          role="menuitem"
          href={`${base}${item.path}`}
          onClick={onNavigate}
          className={itemClass}
        >
          <span className="min-w-0 flex-1">{translate(item.label)}</span>
          {item.path === "/notifications" && unread > 0 ? (
            <span className="rounded-full bg-primary px-1.5 text-micro text-on-primary">
              <span aria-hidden="true">{unread}</span>
              <span className="sr-only">{translate("account.unreadCount", { n: unread })}</span>
            </span>
          ) : null}
        </Link>
      ))}
      <div className="flex items-center justify-between gap-2 border-y border-admin-rule px-3 py-2">
        <span className="text-caption text-admin-soft">{translate("account.language")}</span>
        <LocaleSwitch variant="admin" />
      </div>
    </>
  );
}
