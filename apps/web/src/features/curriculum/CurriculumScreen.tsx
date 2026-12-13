"use client";

import { AdminPage } from "@/components/admin/AdminPage";
import { useMessages } from "@/lib/locale";

import { AcademicYears } from "./AcademicYears";

export function CurriculumScreen() {
  const { translate } = useMessages();
  return (
    <AdminPage
      icon="curriculum"
      title={translate("admin.academicYears")}
      description={translate("admin.academicYearsSubtitle")}
      gap="gap-4"
    >
      <AcademicYears />
    </AdminPage>
  );
}
