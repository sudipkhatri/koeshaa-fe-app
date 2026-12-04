"use client";

import { useAdminUser } from "@/features/accounts";

export function PublishedByCell({ userId }: { userId: string | null }) {
  const publisher = useAdminUser(userId ?? "", Boolean(userId));
  return <span className="text-caption">{publisher.data?.name ?? "—"}</span>;
}
