import type { MessageKey } from "@keoshaa/i18n";

import type { ChangeKindFilter, ChangeStatusFilter } from "./content-changes-api";

export const changeStatusLabel: Record<ChangeStatusFilter, MessageKey> = {
  waiting: "admin.changeWaiting",
  approved: "admin.changeApproved",
  rejected: "admin.changeRejected",
  applied: "admin.changeApplied",
  any: "admin.anyStatus",
};

export const changeKindLabel: Record<ChangeKindFilter, MessageKey> = {
  any: "admin.anyKind",
  chapter: "admin.chapter",
  topic: "admin.topic",
  concept: "admin.concept",
  question: "admin.questionItem",
};

export function changeStatusMessageKey(status: string): MessageKey | null {
  const value = status.toLowerCase();
  if (value === "waiting") return "admin.changeWaiting";
  if (value === "approved") return "admin.changeApproved";
  if (value === "rejected") return "admin.changeRejected";
  if (value === "applied") return "admin.changeApplied";
  return null;
}

export function changeKindName(entityType: string, translate: (key: MessageKey) => string): string {
  const entity = entityType as ChangeKindFilter;
  if (entity in changeKindLabel && entity !== "any") return translate(changeKindLabel[entity]);
  return entityType;
}
