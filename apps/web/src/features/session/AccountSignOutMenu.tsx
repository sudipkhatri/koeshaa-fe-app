"use client";

import { useState, type Ref } from "react";

import { useMessages } from "@/lib/locale";

const itemClass =
  "flex min-h-12 w-full cursor-pointer items-center rounded-lg px-3 text-left text-small font-semibold text-admin-ink hover:bg-admin-page focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 md:min-h-9";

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
        className={itemClass}
      >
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
        className={itemClass}
      >
        {translate("common.signOutEverywhere")}
      </button>
    </>
  );
}
