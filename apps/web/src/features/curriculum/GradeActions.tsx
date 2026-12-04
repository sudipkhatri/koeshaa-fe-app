"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useRestoreGrade, useRetireGrade } from "./curriculum-api";

type Grade = components["schemas"]["GradeLevelRead"];

export function GradeActions({ grade, onEdit }: { grade: Grade; onEdit: () => void }) {
  const { locale, translate } = useMessages();
  const retire = useRetireGrade();
  const restore = useRestoreGrade();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(grade.retired_at);
  const pending = retire.isPending || restore.isPending;

  async function onToggle() {
    setFailure(null);
    try {
      if (retired) await restore.mutateAsync(grade.id);
      else await retire.mutateAsync(grade.id);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <AdminButton tone="quiet" size="sm" onClick={onEdit}>
          {translate("admin.edit")}
        </AdminButton>
        <AdminButton tone="quiet" size="sm" pending={pending} onClick={() => void onToggle()}>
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
