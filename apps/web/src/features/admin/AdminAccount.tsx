"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { AccountMenuItems } from "@/features/account";
import { AccountSignOutMenu } from "@/features/session/AccountSignOutMenu";
import { useDismissibleMenu } from "@/features/session/useDismissibleMenu";
import { useMessages } from "@/lib/locale";

import { useAccount } from "./api";
import { initials } from "./nav-counts";
import { roleLabel, usePrimaryRole } from "./shell-api";

export function AdminAccount({
  compact,
  onSignOut,
  onSignOutEverywhere,
}: {
  compact: boolean;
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
      className={`grid shrink-0 place-items-center rounded-full bg-primary-tint text-caption font-semibold text-admin-on-tint ${compact ? "size-8.5" : "size-8"}`}
    >
      {initials(name)}
    </span>
  );

  return (
    <div
      ref={rootRef}
      className={`relative ${compact ? "mt-auto" : "mt-auto border-t border-admin-rule pt-4"}`}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={compact && roleText ? `${name} · ${roleText}` : undefined}
        onClick={() => setOpen((current) => !current)}
        className={`flex cursor-pointer items-center gap-2.5 rounded-lg text-left hover:bg-admin-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${compact ? "" : "-mx-1 w-full p-1"}`}
      >
        {avatar}
        {compact ? null : (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-caption font-semibold">{name}</span>
            {roleText ? <span className="text-micro text-admin-soft">{roleText}</span> : null}
          </span>
        )}
        <span className="sr-only">{translate("admin.accountOptions")}</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={translate("admin.accountOptions")}
          className="absolute bottom-0 left-full z-40 ml-3 w-64 rounded-xl border border-admin-border bg-admin-surface p-1 shadow-card"
        >
          <AccountMenuItems base="/admin/account" firstItemRef={itemRef} onNavigate={close} />
          <AccountSignOutMenu onSignOut={onSignOut} onSignOutEverywhere={onSignOutEverywhere} />
        </div>
      ) : null}
    </div>
  );
}
