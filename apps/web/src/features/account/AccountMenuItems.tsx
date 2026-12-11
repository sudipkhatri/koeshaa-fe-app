"use client";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";
import type { Ref } from "react";

import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { initials } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import { useMe } from "./api";

const itemClass =
  "flex min-h-11 w-full items-center gap-2.5 rounded-square px-3 text-left text-small font-medium text-admin-ink hover:bg-admin-page focus-visible:outline-2 focus-visible:outline-primary";

const LINKS: readonly { path: string; label: MessageKey; icon: AdminIconName }[] = [
  { path: "", label: "account.myAccount", icon: "user" },
];

/** Who is signed in, and a link to their account page, for an account menu. */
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
  const user = me.data?.user;
  const type = me.data?.account_type;

  return (
    <>
      {user ? (
        <div className="flex items-center gap-2.5 px-3 pt-2.5 pb-3">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-admin-brand-soft text-caption font-bold text-admin-on-tint"
          >
            {initials(user.name)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-small font-semibold">{user.name}</span>
            {type ? (
              <span className="text-micro text-admin-soft">
                {translate(`account.accountType.${type}`)}
              </span>
            ) : null}
          </span>
        </div>
      ) : null}
      {user ? <div className="mx-2 mb-1.5 border-t border-admin-rule" /> : null}
      {LINKS.map((item, index) => (
        <Link
          key={item.path}
          ref={index === 0 ? firstItemRef : undefined}
          role="menuitem"
          href={`${base}${item.path}`}
          onClick={onNavigate}
          className={itemClass}
        >
          <AdminIcon name={item.icon} className="size-4.5 shrink-0" />
          <span className="min-w-0 flex-1">{translate(item.label)}</span>
        </Link>
      ))}
      <div className="mx-2 mt-1.5 mb-1.5 border-t border-admin-rule" />
    </>
  );
}
