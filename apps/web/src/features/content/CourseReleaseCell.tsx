"use client";

import type { components } from "@keoshaa/api-client";
import Link from "next/link";

import { useMessages } from "@/lib/locale";

import { useSubjectReleases } from "./content-api";
import { formatDay } from "@/lib/format";

type Course = components["schemas"]["CourseRead"];

export function CourseReleaseCell({ course }: { course: Course }) {
  const { locale, translate } = useMessages();
  const releases = useSubjectReleases(course.subject_id);
  const release = releases.data?.find((item) => item.id === course.content_release_id);

  return (
    <>
      {release ? (
        <Link href="/admin/releases" className="font-semibold text-primary">
          {translate("admin.versionLabel", { version: String(release.version) })}
        </Link>
      ) : (
        "—"
      )}
      <span className="block text-caption text-admin-soft">
        {!releases.isSuccess
          ? "—"
          : release?.published_at
            ? translate("admin.contentPublished", {
                date: formatDay(release.published_at, locale),
              })
            : translate("admin.neverPublished")}
      </span>
    </>
  );
}
