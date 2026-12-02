import type { MessageKey } from "@keoshaa/i18n";

import type { PromptKind } from "./prompts-api";

export type PromptAction =
  { kind: "route"; href: "/me/devices" | "/me/enrolment" | "/me/security" } | { kind: "dismiss" };

type PromptCopy = {
  title: MessageKey;
  body: MessageKey;
  action: MessageKey;
  actionKind: PromptAction;
};

/** One place for Home nudge copy and primary CTA routing (DRY). */
export const PROMPT_COPY: Record<PromptKind, PromptCopy> = {
  optionals: {
    title: "prompts.optionals.title",
    body: "prompts.optionals.body",
    action: "prompts.optionals.action",
    actionKind: { kind: "route", href: "/me/enrolment" },
  },
  second_device: {
    title: "prompts.second_device.title",
    body: "prompts.second_device.body",
    action: "prompts.second_device.action",
    actionKind: { kind: "route", href: "/me/devices" },
  },
  new_year: {
    title: "prompts.new_year.title",
    body: "prompts.new_year.body",
    action: "prompts.new_year.action",
    actionKind: { kind: "route", href: "/me/enrolment" },
  },
  first_minute: {
    title: "prompts.first_minute.title",
    body: "prompts.first_minute.body",
    action: "prompts.first_minute.action",
    actionKind: { kind: "dismiss" },
  },
  target: {
    title: "prompts.target.title",
    body: "prompts.target.body",
    action: "prompts.target.action",
    actionKind: { kind: "dismiss" },
  },
  coming_soon: {
    title: "prompts.coming_soon.title",
    body: "prompts.coming_soon.body",
    action: "prompts.coming_soon.action",
    actionKind: { kind: "dismiss" },
  },
  save: {
    title: "prompts.save.title",
    body: "prompts.save.body",
    action: "prompts.save.action",
    actionKind: { kind: "dismiss" },
  },
  install: {
    title: "prompts.install.title",
    body: "prompts.install.body",
    action: "prompts.install.action",
    actionKind: { kind: "dismiss" },
  },
  reminder: {
    title: "prompts.reminder.title",
    body: "prompts.reminder.body",
    action: "prompts.reminder.action",
    actionKind: { kind: "dismiss" },
  },
};
