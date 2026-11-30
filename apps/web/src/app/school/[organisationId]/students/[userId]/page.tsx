import { SchoolStudentDetailScreen } from "@/features/school-portal/SchoolStudentDetailScreen";

export const instant = false;

export default async function SchoolStudentDetailPage({
  params,
}: {
  params: Promise<{ organisationId: string; userId: string }>;
}) {
  const { organisationId, userId } = await params;
  return <SchoolStudentDetailScreen organisationId={organisationId} userId={userId} />;
}
