"use client";

import type { components } from "@keoshaa/api-client";

import { FieldLabel } from "@/components/admin/AdminTextInput";
import { StatusPill } from "@/components/ui/StatusPill";
import { useMessages } from "@/lib/locale";

type Role = components["schemas"]["RoleRead"];

/** Description (editable) and the facts fixed when the role was created. */
export function RoleDetails({
  role,
  description,
  readOnly,
  onDescription,
}: {
  role: Role;
  description: string;
  readOnly: boolean;
  onDescription: (value: string) => void;
}) {
  const { translate } = useMessages();
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-admin-border bg-admin-surface p-5">
      <h2 className="text-body font-semibold">{translate("admin.detailsHeading")}</h2>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="role-description">{translate("admin.description")}</FieldLabel>
        <textarea
          id="role-description"
          rows={4}
          value={description}
          disabled={readOnly}
          className="min-h-24 rounded-square border border-admin-border bg-admin-surface px-3 py-2 text-admin-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-admin-subtle"
          onChange={(event) => onDescription(event.target.value)}
        />
        <p className="text-micro text-admin-soft">{translate("admin.roleDescriptionHint")}</p>
      </div>
      <dl className="flex flex-col gap-3 border-t border-admin-rule pt-4 text-caption">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-admin-soft">{translate("admin.scope")}</dt>
          <dd>
            <StatusPill tone={role.scope_kind === "platform" ? "primary" : "reward"}>
              {translate(
                role.scope_kind === "platform" ? "admin.scopePlatform" : "admin.scopeOrganisation",
              )}
            </StatusPill>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-admin-soft">{translate("admin.givenTo")}</dt>
          <dd>
            {translate("admin.accountsOfKind", {
              kind: translate(`admin.userKind.${role.account_kind}`),
            })}
          </dd>
        </div>
      </dl>
      <p className="text-micro text-admin-soft">{translate("admin.fixedNote")}</p>
    </section>
  );
}
