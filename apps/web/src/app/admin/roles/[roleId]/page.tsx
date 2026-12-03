import { RolesScreen } from "@/features/access";

export const instant = false;

export default async function RolePage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <RolesScreen roleId={roleId} />;
}
