"use client";

import { EmptyState } from "@/components/admin/EmptyState";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";

import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import { ApiNote } from "./school-ui";

export function SchoolStubScreen({
  organisationId,
  titleKey,
  noteKey,
}: {
  organisationId: string;
  titleKey: MessageKey;
  noteKey: MessageKey;
}) {
  const { translate } = useMessages();
  return (
    <SchoolPage
      icon="info"
      title={translate(titleKey)}
      actions={
        <Link
          href={`/school/${organisationId}/import`}
          className="inline-flex min-h-12 items-center justify-center rounded-square bg-primary px-4 text-small font-semibold text-on-primary hover:bg-primary-pressed md:h-10 md:min-h-0"
        >
          {translate("school.addStudents")}
        </Link>
      }
    >
      <ApiNote what={translate(noteKey)} />
      <EmptyState
        kind="empty"
        title={translate("school.comingSoonTitle")}
        message={translate("school.comingSoonBody")}
      />
    </SchoolPage>
  );
}
