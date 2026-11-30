import { SchoolClassProgressScreen } from "@/features/school-portal/SchoolClassProgressScreen";

export const instant = false;

export default async function SchoolClassProgressPage({
  params,
  searchParams,
}: {
  params: Promise<{ organisationId: string; gradeLevelId: string }>;
  searchParams: Promise<{ section?: string }>;
}) {
  const { organisationId, gradeLevelId } = await params;
  const { section } = await searchParams;
  return (
    <SchoolClassProgressScreen
      organisationId={organisationId}
      gradeLevelId={gradeLevelId}
      section={section ?? ""}
    />
  );
}
