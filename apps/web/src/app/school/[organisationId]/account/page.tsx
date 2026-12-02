import { SchoolAccountScreen } from "@/features/school-portal/SchoolAccountScreen";

export const instant = false;

export default async function SchoolAccountPage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return <SchoolAccountScreen organisationId={organisationId} section="profile" />;
}
