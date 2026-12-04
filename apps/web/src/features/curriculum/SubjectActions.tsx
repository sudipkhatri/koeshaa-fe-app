"use client";

import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useRestoreSubject, useRetireSubject, type ListedSubject } from "./subjects-api";

export function SubjectActions({
  subject,
  onChange,
  onEdit,
}: {
  subject: ListedSubject;
  onChange: () => void;
  onEdit: () => void;
}) {
  const { locale, translate } = useMessages();
  const retire = useRetireSubject();
  const restore = useRestoreSubject();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(subject.retired_at);

  async function onToggle() {
    setFailure(null);
    try {
      if (retired) await restore.mutateAsync(subject.id);
      else await retire.mutateAsync(subject.id);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <AdminButton tone="quiet" size="sm" onClick={onChange}>
          {translate("admin.change")}
        </AdminButton>
        <AdminButton tone="quiet" size="sm" onClick={onEdit}>
          {translate("admin.edit")}
        </AdminButton>
        <AdminButton
          tone="quiet"
          size="sm"
          pending={retire.isPending || restore.isPending}
          onClick={() => void onToggle()}
        >
          {translate(retired ? "admin.bringBack" : "admin.retire")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
