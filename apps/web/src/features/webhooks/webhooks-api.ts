"use client";

import type { components } from "@keoshaa/api-client";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, PAGE_LIMIT, cursorPage, requireData } from "@/lib/pagination";

import { eventNames, type WebhookCreateValues } from "./webhook-schemas";

type Schemas = components["schemas"];
type DeliveryStatus = Schemas["DeliveryStatus"];

type Channel = Schemas["Channel"];

type Webhook = Schemas["WebhookRead"];

type WebhookCreated = Schemas["WebhookCreated"];

type Delivery = Schemas["DeliveryRead"];

const webhookKeys = {
  webhooks: ["admin", "webhooks"] as const,
  deliveries: (status: DeliveryStatus | null, channel: Channel | null) =>
    ["admin", "deliveries", status, channel] as const,
};

export function useWebhooks() {
  return useInfiniteQuery({
    queryKey: webhookKeys.webhooks,
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/notifications/admin/webhooks", {
        params: { query: { limit: PAGE_LIMIT, ...(pageParam ? { cursor: pageParam } : {}) } },
      });
      return cursorPage<Webhook>(data);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useCreateWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: WebhookCreateValues) => {
      const { data } = await api.POST("/api/v1/notifications/admin/webhooks", {
        body: {
          name: values.name.trim(),
          url: values.url.trim(),
          format: values.format.trim(),
          events: eventNames(values.events),
        },
      });
      return requireData<WebhookCreated>(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: webhookKeys.webhooks });
    },
  });
}

export function useUpdateWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { endpointId: string; active: boolean }) => {
      const { data } = await api.PATCH("/api/v1/notifications/admin/webhooks/{endpoint_id}", {
        params: { path: { endpoint_id: input.endpointId } },
        body: { active: input.active },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: webhookKeys.webhooks });
    },
  });
}

export function useDeleteWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (endpointId: string) => {
      await api.DELETE("/api/v1/notifications/admin/webhooks/{endpoint_id}", {
        params: { path: { endpoint_id: endpointId } },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: webhookKeys.webhooks });
    },
  });
}

export function useDeliveries(status: DeliveryStatus | null, channel: Channel | null) {
  return useInfiniteQuery({
    queryKey: webhookKeys.deliveries(status, channel),
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/notifications/admin/deliveries", {
        params: {
          query: {
            limit: PAGE_LIMIT,
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(status ? { status } : {}),
            ...(channel ? { channel } : {}),
          },
        },
      });
      return cursorPage<Delivery>(data);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}
