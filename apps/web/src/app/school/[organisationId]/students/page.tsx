import { SchoolStudentsScreen } from "@/features/school-portal/SchoolStudentsScreen";

export const instant = false;

export default async function SchoolStudentsPage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return <SchoolStudentsScreen organisationId={organisationId} />;
}
