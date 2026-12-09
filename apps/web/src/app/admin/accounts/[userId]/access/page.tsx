import { AccessScreen } from "@/features/access";

export const instant = false;

export default async function AccountAccessPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <AccessScreen userId={userId} />;
}
