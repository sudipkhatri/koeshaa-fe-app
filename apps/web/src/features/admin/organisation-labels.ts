import type { MessageKey } from "@keoshaa/i18n";

import type { PillTone } from "@/components/ui/StatusPill";

type Translate = (key: MessageKey) => string;

export function organisationTone(status: string): PillTone {
  if (status === "suspended") return "reward";
  if (status === "closed") return "quiet";
  return "success";
}

export function organisationStatusLabel(status: string, translate: Translate): string {
  if (status === "active" || status === "suspended" || status === "closed") {
    return translate(`admin.organisationStatus.${status}`);
  }
  return status;
}
