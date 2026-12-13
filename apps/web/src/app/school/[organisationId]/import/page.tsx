import { SchoolImportScreen } from "@/features/school-portal";

export const instant = false;

export default async function SchoolImportPage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  return <SchoolImportScreen organisationId={organisationId} />;
}
