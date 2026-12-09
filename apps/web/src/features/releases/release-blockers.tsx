"use client";

import { isApiError } from "@keoshaa/core";

import { useMessages } from "@/lib/locale";

import { AdminButtonLink } from "@/components/admin/AdminButton";
import { changeKindName } from "@/features/content";

export type ReleaseBlocker = { kind: string; id: string };

/** The items a refused publish names (`UNREVIEWED_ITEMS`, each detail field is `kind:id`). */
export function releaseBlockers(error: unknown): ReleaseBlocker[] {
  if (!isApiError(error, "UNREVIEWED_ITEMS")) return [];
  return error.details.flatMap((detail) => {
    const [kind, id] = detail.field?.split(":") ?? [];
    return kind && id ? [{ kind, id }] : [];
  });
}

export function ReleaseBlockers({ blockers }: { blockers: readonly ReleaseBlocker[] }) {
  const { translate } = useMessages();
  if (blockers.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-admin-rule px-5 py-3 text-caption">
      <p className="text-admin-danger">{translate("admin.publishBlocked")}</p>
      <ul className="flex flex-col gap-1">
        {blockers.map((blocker) => (
          <li key={`${blocker.kind}:${blocker.id}`} className="font-mono text-micro">
            {translate("admin.publishBlockedItem", {
              kind: changeKindName(blocker.kind, translate),
              id: blocker.id,
            })}
          </li>
        ))}
      </ul>
      <div>
        <AdminButtonLink href="/admin/content/changes" tone="quiet" size="sm">
          {translate("admin.publishBlockedReview")}
        </AdminButtonLink>
      </div>
    </div>
  );
}
