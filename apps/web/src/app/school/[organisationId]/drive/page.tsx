import { SchoolStubScreen } from "@/features/school-portal";

export const instant = false;

/**
 * Deep links land on the capability gate (Drive is not offered in school nav).
 * Kept as a stub route so the path remains valid.
 */
export default async function SchoolDrivePage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return (
    <SchoolStubScreen
      organisationId={organisationId}
      titleKey="school.drive"
      noteKey="school.driveNote"
    />
  );
}
