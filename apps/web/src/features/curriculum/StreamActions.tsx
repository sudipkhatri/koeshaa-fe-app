"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useRestoreStream, useRetireStream } from "./curriculum-api";

export type StreamRow = components["schemas"]["StreamRead"];

export function StreamActions({ stream, onEdit }: { stream: StreamRow; onEdit: () => void }) {
  const { locale, translate } = useMessages();
  const retire = useRetireStream();
  const restore = useRestoreStream();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(stream.retired_at);
  const pending = retire.isPending || restore.isPending;

  async function onToggle() {
    setFailure(null);
    try {
      if (retired) await restore.mutateAsync(stream.id);
      else await retire.mutateAsync(stream.id);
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
