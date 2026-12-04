"use client";

import { toast } from "@/lib/toast";
import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { FormAlert } from "@/components/admin/FormAlert";
import { OffCanvas, OffCanvasSection } from "@/components/admin/OffCanvas";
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
      defaultWidth={1120}
      saveLabel={translate("admin.savePermissions")}
      pending={update.isPending}
      saveDisabled={readOnly || !dirty}
      onSave={() =>
        update.mutate(
          { description, permissions: [...selected] },
          {
            onSuccess: () =>
              toast({
                variant: "success",
                title: translate("admin.permissionsSaved"),
                description: role.name,
              }),
            onError: () =>
              toast({
                variant: "error",
                title: translate("admin.toast.saveFailed"),
                description: role.name,
              }),
          },
        )
      }
      footerNote={
        readOnly ? (
          <span className="inline-flex items-center gap-1.5">
            <AdminIcon name="lock" className="size-3.5" />
            {translate("admin.systemRoleNote")}
          </span>
        ) : failure ? (
          <FormAlert message={failure} />
        ) : matchesSaved ? (
          <span role="status">{translate("admin.permissionsSaved")}</span>
        ) : dirty ? (
          <span className="font-semibold text-admin-ink">{translate("admin.unsavedChanges")}</span>
        ) : null
      }
    >
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RoleDetails
            role={role}
            description={description}
            readOnly={readOnly}
            onDescription={setDescription}
          />
        </div>
        {readOnly ? (
          <OffCanvasSection
            title={translate("admin.builtIn")}
            description={translate("admin.systemRoleNote")}
          />
        ) : (
          <OffCanvasSection
            title={translate("admin.deleteRole")}
            description={translate("admin.deleteRoleNote")}
            action={<DeleteRoleButton role={role} onDeleted={onClose} />}
          />
        )}
      </div>
      <PermissionMatrix
        catalog={catalog}
        selected={selected}
        readOnly={readOnly}
        onChange={setSelected}
      />
    </OffCanvas>
  );
}
