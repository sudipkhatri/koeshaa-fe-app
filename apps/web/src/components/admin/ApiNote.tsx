"use client";

import { useMessages } from "@/lib/locale";

import { AdminIcon } from "./AdminIcon";

/** The boards' dashed panel for anything drawn without an endpoint behind it. */
export function ApiNote({ what }: { what: string }) {
  const { translate } = useMessages();
  return (
    <div className="flex gap-3 rounded-xl border border-dashed border-admin-dashed bg-admin-rule px-4 py-3.5 text-admin-quiet">
      <span className="mt-px">
        <AdminIcon name="info" className="size-5" />
      </span>
      <p className="text-caption">
        <strong className="font-semibold text-admin-ink">{translate("admin.apiToBeAdded")}.</strong>{" "}
        {what}
      </p>
    </div>
  );
}

/** A small inline marker for one control or figure without an endpoint. */
export function ApiTag() {
  const { translate } = useMessages();
  return (
    <span className="inline-flex w-fit items-center rounded-full border border-dashed border-admin-dashed bg-admin-rule px-2 py-px text-tag font-semibold text-admin-quiet">
      {translate("admin.apiToBeAdded")}
    </span>
  );
}
