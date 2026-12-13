"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { AccountMenuItems } from "@/features/account";
import { AccountSignOutMenu, useDismissibleMenu } from "@/features/session";
import { useMessages } from "@/lib/locale";

import { useAccount } from "./account-api";
import { initials } from "@/lib/format";
import { roleLabel, usePrimaryRole } from "./shell-api";

export function AdminAccount({
  onSignOut,
  onSignOutEverywhere,
}: {
  onSignOut: () => void;
  onSignOutEverywhere: () => Promise<unknown>;
}) {
  const { translate } = useMessages();
  const account = useAccount();
  const user = account.data?.user;
  const role = usePrimaryRole(user?.id);
  const name = user?.name ?? "";
  const roleText = role.data ? roleLabel(role.data) : "";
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

  const avatar = (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center size-9 rounded-full bg-admin-brand-soft text-caption font-bold text-admin-on-tint`}
    >
      {initials(name)}
    </span>
  );

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full bg-admin-surface p-1 text-left shadow-soft hover:bg-admin-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:pr-3`}
      >
        {avatar}
        <span className="hidden max-w-40 min-w-0 flex-col md:flex">
          <span className="truncate text-caption leading-tight font-semibold">{name}</span>
          {roleText ? (
            <span className="truncate text-micro leading-tight text-admin-soft">{roleText}</span>
          ) : null}
        </span>
        <span className="sr-only">{translate("admin.accountOptions")}</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={translate("admin.accountOptions")}
          className="absolute top-full right-0 z-40 mt-2 w-65 rounded-2xl bg-admin-surface p-2 shadow-menu"
        >
          <AccountMenuItems base="/admin/account" firstItemRef={itemRef} onNavigate={close} />
          <AccountSignOutMenu onSignOut={onSignOut} onSignOutEverywhere={onSignOutEverywhere} />
        </div>
      ) : null}
    </div>
  );
}
