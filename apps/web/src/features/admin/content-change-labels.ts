import type { MessageKey } from "@keoshaa/i18n";

import type { ChangeKindFilter, ChangeStatusFilter } from "./content-changes-api";

export const changeStatusLabel: Record<ChangeStatusFilter, MessageKey> = {
  in_review: "admin.changeWaiting",
  approved: "admin.changeApproved",
  rejected: "admin.changeRejected",
  draft: "admin.changeDraft",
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
  if (value === "in_review") return "admin.changeWaiting";
  if (value === "approved") return "admin.changeApproved";
  if (value === "rejected") return "admin.changeRejected";
  if (value === "draft") return "admin.changeDraft";
  return null;
}

export function changeKindName(entityType: string, translate: (key: MessageKey) => string): string {
  const entity = entityType as ChangeKindFilter;
  if (entity in changeKindLabel && entity !== "any") return translate(changeKindLabel[entity]);
  return entityType;
}
