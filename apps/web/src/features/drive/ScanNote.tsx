"use client";

import { useMessages } from "@/lib/locale";

const BLOCKED = ["infected", "rejected", "failed"] as const;
type Blocked = (typeof BLOCKED)[number];

const isBlocked = (status: string): status is Blocked =>
  (BLOCKED as readonly string[]).includes(status);

/** Says why a file cannot be opened yet; nothing for a clean file. */
export function ScanNote({ status }: { status: string | null }) {
  const { translate } = useMessages();
  if (status === "pending") {
    return (
      <span className="text-caption text-on-reward-tint">{translate("drive.scan.pending")}</span>
    );
  }
  if (status && isBlocked(status)) {
    return (
      <span className="text-caption text-admin-danger">{translate(`drive.scan.${status}`)}</span>
    );
  }
  return null;
}
