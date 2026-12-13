"use client";

import { AdminButton } from "@/components/admin/AdminButton";
import { Modal } from "@/components/admin/Modal";
import { useMessages } from "@/lib/locale";

import type { ConfirmedAccountAction } from "./accounts-bulk-api";

export function AccountActionConfirm({
  action,
  count,
  onConfirm,
  onCancel,
}: {
  action: ConfirmedAccountAction;
  count: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { translate } = useMessages();
  const label = translate(`admin.bulk.${action}`);

  return (
    <Modal title={label} closeLabel={translate("admin.closePanel")} onClose={onCancel}>
      <p className="text-caption text-admin-soft">
        {translate(`admin.bulkConfirm.${action}`, { count })}
      </p>
      <div className="flex justify-end gap-2.5">
        <AdminButton tone="quiet" onClick={onCancel}>
          {translate("admin.cancel")}
        </AdminButton>
        <AdminButton tone="danger" onClick={onConfirm}>
          {label}
        </AdminButton>
      </div>
    </Modal>
  );
}
