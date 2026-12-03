"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { FormAlert } from "@/components/admin/FormAlert";
import { Modal } from "@/components/admin/Modal";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useDeleteRole } from "./rbac-api";

type Role = components["schemas"]["RoleRead"];

/** Deletes a custom role after the person confirms. */
export function DeleteRoleButton({ role, onDeleted }: { role: Role; onDeleted: () => void }) {
  const { locale, translate } = useMessages();
  const remove = useDeleteRole(role.id);
  const [confirming, setConfirming] = useState(false);
  const failure = remove.error
    ? errorMessage(remove.error, translate, (seconds) => formatRetryTime(seconds, locale))
    : undefined;

  return (
    <>
      <AdminButton tone="dangerQuiet" onClick={() => setConfirming(true)}>
        {translate("admin.deleteRoleButton")}
      </AdminButton>
      {confirming ? (
        <Modal
          title={translate("admin.deleteRoleTitle")}
          closeLabel={translate("admin.closePanel")}
          onClose={() => setConfirming(false)}
        >
          <p className="text-caption text-admin-soft">
            {translate("admin.deleteRoleConfirm", { name: role.name })}
          </p>
          <FormAlert message={failure} />
          <div className="flex justify-end gap-2.5">
            <AdminButton tone="quiet" onClick={() => setConfirming(false)}>
              {translate("admin.cancel")}
            </AdminButton>
            <AdminButton
              tone="danger"
              pending={remove.isPending}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => {
                    setConfirming(false);
                    onDeleted();
                  },
                })
              }
            >
              {translate("admin.deleteRoleButton")}
            </AdminButton>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
