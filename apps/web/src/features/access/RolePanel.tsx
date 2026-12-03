"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { FormAlert } from "@/components/admin/FormAlert";
import { OffCanvas } from "@/components/admin/OffCanvas";
import { StatusPill } from "@/components/ui/StatusPill";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { DeleteRoleButton } from "./DeleteRoleButton";
import { PermissionMatrix } from "./PermissionMatrix";
import { RoleDetails } from "./RoleDetails";
import { useUpdateRole } from "./rbac-api";

type Role = components["schemas"]["RoleRead"];
type Permission = components["schemas"]["PermissionRead"];

function sameSet(a: Set<string>, b: string[]): boolean {
  return a.size === b.length && b.every((name) => a.has(name));
}

/** One role in the side panel: permissions, description, and delete for custom roles. */
export function RolePanel({
  role,
  catalog,
  onClose,
}: {
  role: Role;
  catalog: Permission[];
  onClose: () => void;
}) {
  const { locale, translate } = useMessages();
  const update = useUpdateRole(role.id);
  const [description, setDescription] = useState(role.description);
  const [selected, setSelected] = useState(() => new Set(role.permissions));
  const readOnly = role.is_system;
  const saved = update.variables;
  const matchesSaved =
    update.isSuccess &&
    saved !== undefined &&
    description === saved.description &&
    sameSet(selected, saved.permissions);
  const dirty =
    !matchesSaved && (description !== role.description || !sameSet(selected, role.permissions));
  const failure = update.error
    ? errorMessage(update.error, translate, (seconds) => formatRetryTime(seconds, locale))
    : undefined;

  return (
    <OffCanvas
      title={role.name}
      subtitle={
        <>
          <StatusPill tone={role.scope_kind === "platform" ? "primary" : "reward"}>
            {translate(
              role.scope_kind === "platform" ? "admin.scopePlatform" : "admin.scopeOrganisation",
            )}
          </StatusPill>
          <StatusPill tone="quiet">{translate(`admin.userKind.${role.account_kind}`)}</StatusPill>
          {role.is_system ? (
            <StatusPill tone="quiet">{translate("admin.builtIn")}</StatusPill>
          ) : null}
        </>
      }
      onClose={onClose}
      readOnly={readOnly}
      saveLabel={translate("admin.savePermissions")}
      pending={update.isPending}
      saveDisabled={!dirty}
      onSave={() => update.mutate({ description, permissions: [...selected] })}
      footerNote={
        failure ? (
          <FormAlert message={failure} />
        ) : matchesSaved ? (
          <span role="status">{translate("admin.permissionsSaved")}</span>
        ) : dirty ? (
          <span className="font-semibold text-admin-ink">{translate("admin.unsavedChanges")}</span>
        ) : null
      }
    >
      {readOnly ? (
        <p className="flex items-center gap-2.5 rounded-xl border border-admin-border bg-admin-surface px-4 py-3 text-caption text-admin-quiet">
          <AdminIcon name="lock" className="size-4.5 text-admin-soft" />
          {translate("admin.systemRoleNote")}
        </p>
      ) : null}
      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-0 grow basis-96">
          <PermissionMatrix
            catalog={catalog}
            selected={selected}
            readOnly={readOnly}
            onChange={setSelected}
          />
        </div>
        <div className="min-w-0 grow basis-72">
          <RoleDetails
            role={role}
            description={description}
            readOnly={readOnly}
            onDescription={setDescription}
          />
        </div>
      </div>
      {readOnly ? null : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-admin-danger-line bg-admin-surface px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-caption font-semibold text-admin-danger">
              {translate("admin.deleteRole")}
            </h3>
            <p className="text-micro text-admin-soft">{translate("admin.deleteRoleNote")}</p>
          </div>
          <DeleteRoleButton role={role} onDeleted={onClose} />
        </section>
      )}
    </OffCanvas>
  );
}
