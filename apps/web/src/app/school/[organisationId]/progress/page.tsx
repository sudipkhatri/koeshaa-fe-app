import { SchoolProgressScreen } from "@/features/school-portal";

export const instant = false;

export default async function SchoolProgressPage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return <SchoolProgressScreen organisationId={organisationId} />;
}
