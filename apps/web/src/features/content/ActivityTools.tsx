"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import {
  useArchiveActivity,
  useReorderSection,
  useSetActivityVisibility,
  useUnarchiveActivity,
} from "./activities-api";

export function ActivityTools() {
  const { translate } = useMessages();
  const { failure, run } = useActionError();
  const [activityId, setActivityId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [activityIds, setActivityIds] = useState("");

  const setVisibility = useSetActivityVisibility(activityId.trim());
  const archive = useArchiveActivity(activityId.trim());
  const unarchive = useUnarchiveActivity(activityId.trim());
  const reorderSection = useReorderSection(sectionId.trim());

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.activityId")}
          value={activityId}
          onChange={(e) => setActivityId(e.target.value)}
        />
        <AdminButton
          tone="quiet"
          size="sm"
          pending={setVisibility.isPending}
          disabled={!activityId.trim()}
          onClick={() => void run(() => setVisibility.mutateAsync({ visible: true }))}
        >
          {translate("admin.showActivity")}
        </AdminButton>
        <AdminButton
          tone="quiet"
          size="sm"
          pending={setVisibility.isPending}
          disabled={!activityId.trim()}
          onClick={() => void run(() => setVisibility.mutateAsync({ visible: false }))}
        >
          {translate("admin.hideActivity")}
        </AdminButton>
        <AdminButton
          tone="dangerQuiet"
          size="sm"
          pending={archive.isPending}
          disabled={!activityId.trim()}
          onClick={() => void run(() => archive.mutateAsync())}
        >
          {translate("admin.archiveActivity")}
        </AdminButton>
        <AdminButton
          size="sm"
          pending={unarchive.isPending}
          disabled={!activityId.trim()}
          onClick={() => void run(() => unarchive.mutateAsync())}
        >
          {translate("admin.unarchiveActivity")}
        </AdminButton>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.sectionId")}
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.activityIdsOrdered")}
          value={activityIds}
          onChange={(e) => setActivityIds(e.target.value)}
        />
        <AdminButton
          tone="quiet"
          size="sm"
          pending={reorderSection.isPending}
          disabled={!sectionId.trim() || !activityIds.trim()}
          onClick={() =>
            void run(() =>
              reorderSection.mutateAsync({
                activity_ids: activityIds.split(/[\s,]+/).filter(Boolean),
              }),
            )
          }
        >
          {translate("admin.reorderSection")}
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
