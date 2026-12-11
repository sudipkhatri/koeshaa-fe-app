"use client";

import { useState, type Ref } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

const itemClass =
  "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-square px-3 text-left text-small font-medium hover:bg-admin-page focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60";

export function AccountSignOutMenu({
  onSignOut,
  onSignOutEverywhere,
  firstItemRef,
}: {
  onSignOut: () => void;
  onSignOutEverywhere: () => Promise<unknown>;
  firstItemRef?: Ref<HTMLButtonElement>;
}) {
  const { translate } = useMessages();
  const [pending, setPending] = useState(false);

  return (
    <>
      <button
        ref={firstItemRef}
        type="button"
        role="menuitem"
        disabled={pending}
        onClick={onSignOut}
        className={`${itemClass} text-admin-ink`}
      >
        <AdminIcon name="logout" className="size-4.5 shrink-0" />
        {translate("common.signOut")}
      </button>
      <button
        type="button"
        role="menuitem"
        disabled={pending}
        onClick={() => {
          setPending(true);
          void Promise.resolve(onSignOutEverywhere()).finally(() => setPending(false));
        }}
        className={`${itemClass} text-admin-bad-ink hover:bg-admin-bad-tint`}
      >
        <AdminIcon name="logout" className="size-4.5 shrink-0" />
        {translate("common.signOutEverywhere")}
      </button>
    </>
  );
}
