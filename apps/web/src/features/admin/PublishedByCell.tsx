"use client";

import { useAdminUser } from "./account-detail-api";

export function PublishedByCell({ userId }: { userId: string | null }) {
  const publisher = useAdminUser(userId ?? "", Boolean(userId));
  return <span className="text-caption">{publisher.data?.name ?? "—"}</span>;
}
