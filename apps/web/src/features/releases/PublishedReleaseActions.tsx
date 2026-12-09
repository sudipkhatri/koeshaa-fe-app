"use client";

import { NetworkError } from "@keoshaa/core";
import { useState } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { ApiTag } from "@/components/admin/ApiNote";
import { usePinCourse, type Course, type Release } from "./releases-api";
import { UnpublishForm } from "./UnpublishForm";

export function PublishedReleaseActions({
  release,
  subjectId,
  courses,
  coursesReady,
}: {
  release: Release;
  subjectId: string;
  courses: Course[];
  coursesReady: boolean;
}) {
  const { locale, translate } = useMessages();
  const pin = usePinCourse();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const chosen = courses.find((course) => course.id === courseId) ?? courses[0];
  const pinned = release.is_pinned;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {pinned ? (
          <span className="text-caption text-admin-soft">{translate("admin.inUse")}</span>
        ) : !coursesReady ? (
          "—"
        ) : courses.length === 0 ? (
          <span className="inline-flex items-center gap-2 text-caption text-admin-soft">
            {translate("admin.noCourseToPin")}
            <ApiTag />
          </span>
        ) : (
          <>
            {courses.length > 1 ? (
              <ChoiceField
                label={translate("admin.pinCourse")}
                value={chosen?.id ?? ""}
                onChange={(event) => setCourseId(event.target.value)}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.id.slice(-8)}
                  </option>
                ))}
              </ChoiceField>
            ) : null}
            <AdminButton
              tone="quiet"
              size="sm"
              pending={pin.isPending}
              disabled={pin.isPending || !chosen}
              onClick={() => {
                if (!chosen) return;
                setError("");
                setOffline(false);
                void pin
                  .mutateAsync({
                    courseId: chosen.id,
                    contentReleaseId: release.id,
                    subjectId,
                  })
                  .catch((failure) => {
                    setOffline(failure instanceof NetworkError);
                    setError(
                      errorMessage(failure, translate, (seconds) =>
                        formatRetryTime(seconds, locale),
                      ),
                    );
                  });
              }}
            >
              {translate(offline ? "common.noConnection" : "admin.pinThis")}
            </AdminButton>
          </>
        )}
        <AdminButton
          tone="dangerQuiet"
          size="sm"
          aria-expanded={unpublishing}
          onClick={() => setUnpublishing((open) => !open)}
        >
          {translate("admin.unpublish")}
        </AdminButton>
      </div>
      {unpublishing ? (
        <UnpublishForm
          releaseId={release.id}
          subjectId={subjectId}
          version={release.version}
          onDone={() => setUnpublishing(false)}
        />
      ) : null}
      {error ? <p className="text-micro text-admin-danger">{error}</p> : null}
    </div>
  );
}
