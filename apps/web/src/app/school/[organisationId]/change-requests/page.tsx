import { SchoolChangeRequestsScreen } from "@/features/school-portal";

export const instant = false;

export default async function SchoolChangeRequestsPage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return <SchoolChangeRequestsScreen organisationId={organisationId} />;
}
