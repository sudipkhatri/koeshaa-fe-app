"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useMakeCurrentYear, yearPlace } from "./curriculum-api";
import { kathmanduDate } from "@/lib/format";

type Year = components["schemas"]["AcademicYearRead"];

export function YearActions({ year, onEdit }: { year: Year; onEdit: () => void }) {
  const { locale, translate } = useMessages();
  const makeCurrent = useMakeCurrentYear();
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const place = yearPlace(year, kathmanduDate());

  async function confirm() {
    setFailure(null);
    try {
      await makeCurrent.mutateAsync(year.id);
      setConfirming(false);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {confirming ? (
        <span className="inline-flex flex-wrap items-center justify-end gap-2">
          <span className="text-caption text-admin-soft">
            {translate("admin.makeCurrentNote", { year: year.label })}
          </span>
          <AdminButton size="sm" pending={makeCurrent.isPending} onClick={() => void confirm()}>
            {translate("admin.makeCurrentNow")}
          </AdminButton>
          <AdminButton tone="quiet" size="sm" onClick={() => setConfirming(false)}>
            {translate("admin.cancel")}
          </AdminButton>
        </span>
      ) : (
        <span className="inline-flex flex-wrap justify-end gap-2">
          {place === "next" ? (
            <AdminButton tone="quiet" size="sm" onClick={() => setConfirming(true)}>
              {translate("admin.makeCurrent")}
            </AdminButton>
          ) : null}
          <AdminButton tone="quiet" size="sm" onClick={onEdit}>
            {translate("admin.editDates")}
          </AdminButton>
        </span>
      )}
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
