import { SchoolLeadScreen } from "@/features/school-leads";

export const instant = false;

export default async function SchoolLeadPage({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  return <SchoolLeadScreen leadId={leadId} />;
}
