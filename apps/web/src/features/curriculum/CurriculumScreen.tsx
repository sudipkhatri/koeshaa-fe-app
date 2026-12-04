"use client";

import { useState } from "react";

import { useMessages } from "@/lib/locale";

import { AcademicYears } from "./AcademicYears";
import { AdminButtonLink } from "@/components/admin/AdminButton";
import { AdminPage } from "@/components/admin/AdminPage";
import { GradeLevels } from "./GradeLevels";
import { StreamsPanel } from "./StreamsPanel";

export function CurriculumScreen() {
  const { translate } = useMessages();
  const [showRetired, setShowRetired] = useState(false);

  return (
    <AdminPage
      icon="curriculum"
      title={translate("admin.curriculum")}
      description={translate("admin.curriculumSubtitle")}
      actions={
        <>
          <AdminButtonLink href="/admin/subjects" tone="quiet">
            {translate("admin.subjects")}
          </AdminButtonLink>
          <AdminButtonLink href="/admin/pools" tone="quiet">
            {translate("admin.subjectPools")}
          </AdminButtonLink>
        </>
      }
      gap="gap-6"
    >
      <AcademicYears />
      <div className="flex flex-wrap items-start gap-5">
        <GradeLevels includeRetired={showRetired} onIncludeRetiredChange={setShowRetired} />
        <StreamsPanel includeRetired={showRetired} />
      </div>
    </AdminPage>
  );
}
