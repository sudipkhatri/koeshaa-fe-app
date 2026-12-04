"use client";

import type { components } from "@keoshaa/api-client";

import { StatusPill } from "@/components/ui/StatusPill";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useDeleteWebhook, useUpdateWebhook } from "./webhooks-api";

type Webhook = components["schemas"]["WebhookRead"];

export function WebhookActiveToggle({ webhook }: { webhook: Webhook }) {
  const { translate } = useMessages();
  const update = useUpdateWebhook();

  return (
    <button
      type="button"
      className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label={`${translate(webhook.active ? "admin.pause" : "admin.turnOn")} ${webhook.name}`}
      disabled={update.isPending}
      onClick={() => update.mutate({ endpointId: webhook.id, active: !webhook.active })}
    >
      <StatusPill tone={webhook.active ? "success" : "reward"}>
        {translate(webhook.active ? "admin.active" : "admin.inactive")}
      </StatusPill>
    </button>
  );
}

export function WebhookRemoveButton({ webhook }: { webhook: Webhook }) {
  const { translate } = useMessages();
  const remove = useDeleteWebhook();

  return (
    <AdminButton
      tone="dangerQuiet"
      size="sm"
      pending={remove.isPending}
      onClick={() => remove.mutate(webhook.id)}
    >
      {translate("admin.remove")}
    </AdminButton>
  );
}
