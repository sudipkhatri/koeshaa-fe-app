"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { requireData } from "@/features/admin/api";
import { api } from "@/lib/api";
import { changedFields } from "@/lib/changed-fields";

import type { MethodValues, ProfileValues } from "./schemas";

export type Me = components["schemas"]["MeRead"];
export type User = components["schemas"]["UserRead"];
export type Identifier = components["schemas"]["IdentifierRead"];

const ME_STALE_MS = 60_000;

export const accountKeys = {
  me: ["me"] as const,
};

export function useMe() {
  return useQuery({
    queryKey: accountKeys.me,
    staleTime: ME_STALE_MS,
    queryFn: async (): Promise<Me> => {
      const { data } = await api.GET("/api/v1/me");
      return requireData(data);
    },
  });
}

function storeUser(queryClient: QueryClient, user: User): void {
  queryClient.setQueryData<Me>(accountKeys.me, (current) =>
    current ? { ...current, user } : current,
  );
}

function refreshMe(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: accountKeys.me, exact: true });
}

export function useUpdateProfile(saved: ProfileValues) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: ProfileValues): Promise<User> => {
      const { data } = await api.PATCH("/api/v1/me", {
        body: changedFields(
          { name: values.name.trim(), locale: values.locale },
          { name: saved.name.trim(), locale: saved.locale },
        ),
      });
      return requireData(data);
    },
    onSuccess: (user) => storeUser(queryClient, user),
  });
}

export function useSendMethodCode() {
  return useMutation({
    mutationFn: async (identifier: string) => {
      const { data } = await api.POST("/api/v1/me/identifiers/code", { body: { identifier } });
      return requireData(data);
    },
  });
}

/** Adds a phone or email, or replaces `replaceId` with it when given. */
export function useSaveMethod(replaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: MethodValues & { identifier: string }): Promise<Identifier> => {
      const body = {
        identifier: values.identifier,
        code: values.code,
        current_password: values.currentPassword,
      };
      if (replaceId) {
        const { data } = await api.POST("/api/v1/me/identifiers/replace", {
          body: { ...body, replace_id: replaceId },
        });
        return requireData(data);
      }
      const { data } = await api.POST("/api/v1/me/identifiers", { body });
      return requireData(data);
    },
    onSuccess: () => refreshMe(queryClient),
  });
}

export function useRemoveMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: string; currentPassword: string }): Promise<void> => {
      await api.DELETE("/api/v1/me/identifiers/{identifier_id}", {
        params: { path: { identifier_id: vars.id } },
        body: { current_password: vars.currentPassword },
      });
    },
    onSuccess: () => refreshMe(queryClient),
  });
}
