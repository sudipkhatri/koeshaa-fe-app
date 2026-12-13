"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { AccountMenuItems } from "@/features/account";
import { AccountSignOutMenu, useDismissibleMenu } from "@/features/session";
import { initials } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import { useMe } from "./school-api";

/** The top bar's profile pill (name and role) with My account and sign-out. */
export function SchoolAccount({
  base,
  signOut,
}: {
  base: string;
  signOut: { once: () => void; everywhere: () => Promise<unknown> };
}) {
  const { translate } = useMessages();
  const me = useMe();
  const name = me.data?.user.name ?? "";
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLAnchorElement>(null);
  useDismissibleMenu(open, close, rootRef, triggerRef);
  useEffect(() => {
    if (open) itemRef.current?.focus();
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full bg-admin-surface p-1 text-left shadow-soft hover:bg-admin-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:pr-3"
      >
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-admin-brand-soft text-caption font-bold text-admin-on-tint"
        >
          {initials(name)}
        </span>
        <span className="hidden max-w-40 min-w-0 flex-col leading-tight md:flex">
          <span className="truncate text-caption font-semibold">{name}</span>
          <span className="text-micro text-admin-soft">{translate("school.schoolAdmin")}</span>
        </span>
        <span className="sr-only">{translate("school.accountOptions")}</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={translate("school.accountOptions")}
          className="absolute top-full right-0 z-40 mt-2 w-72 rounded-2xl bg-admin-surface p-1.5 shadow-menu"
        >
          <AccountMenuItems base={`${base}/account`} firstItemRef={itemRef} onNavigate={close} />
          <AccountSignOutMenu onSignOut={signOut.once} onSignOutEverywhere={signOut.everywhere} />
        </div>
      ) : null}
    </div>
  );
}
