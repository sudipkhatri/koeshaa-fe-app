"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "./admin-ui";
import { ColumnCell, StatusPill } from "./DataTable";
import { formatDay } from "./format";
import { useRestoreSubject, useRetireSubject, type ListedSubject } from "./subjects-api";

export function SubjectRow({
  subject,
  kind,
  availability,
  locale,
  onChange,
  onEdit,
}: {
  subject: ListedSubject;
  kind: "compulsory" | "optional" | "none";
  availability: components["schemas"]["AvailabilityRead"] | null;
  locale: "en" | "ne";
  onChange: () => void;
  onEdit: () => void;
}) {
  const { translate } = useMessages();
  const retire = useRetireSubject();
  const restore = useRestoreSubject();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(subject.retired_at);
  const status = availability?.status ?? subject.availability;
  const readiness =
    status === "coming_soon" && availability?.expected_on
      ? translate("admin.availabilityFrom", { date: formatDay(availability.expected_on, locale) })
      : translate(
          status === "partial"
            ? "admin.availabilityPartial"
            : status === "coming_soon"
              ? "admin.availabilitySoon"
              : "admin.availabilityAvailable",
        );
  const tone = status === "partial" ? "reward" : status === "coming_soon" ? "sky" : "success";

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
    <tr className="border-b border-admin-rule last:border-b-0">
      <ColumnCell>
        <span className="text-caption text-admin-soft tabular-nums">
          {subject.curriculum_order}
        </span>
      </ColumnCell>
      <ColumnCell>
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold">{subject.name}</span>
          {retired && subject.retired_at ? (
            <span className="text-caption text-admin-soft">
              {translate("admin.retiredOn", { date: formatDay(subject.retired_at, locale) })}
            </span>
          ) : null}
        </div>
      </ColumnCell>
      <ColumnCell>
        <span className="text-caption text-admin-soft">{subject.code}</span>
      </ColumnCell>
      <ColumnCell>
        <span className={kind === "none" ? "text-caption text-admin-soft" : "text-caption"}>
          {translate(
            kind === "compulsory"
              ? "admin.poolCompulsory"
              : kind === "optional"
                ? "admin.poolOptional"
                : "admin.notInPool",
          )}
        </span>
      </ColumnCell>
      <ColumnCell>
        <StatusPill tone={tone}>{readiness}</StatusPill>
      </ColumnCell>
      <ColumnCell align="right">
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
          <p role="alert" className="mt-1 text-caption text-admin-danger">
            {failure}
          </p>
        ) : null}
      </ColumnCell>
    </tr>
  );
}
