"use client";

import { ApiError, normaliseIdentifier } from "@keoshaa/core";
import type { components } from "@keoshaa/api-client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";
import { changedFields } from "@/lib/changed-fields";

import { organisationIdSchema, schoolDetailsBody, type SchoolDetailsValues } from "./schemas";

type Organisation = components["schemas"]["OrganisationRead"];
type MySchool = components["schemas"]["MySchoolRead"];
type Me = components["schemas"]["MeRead"];

const LIST_STALE_MS = 15_000;
const ulid = organisationIdSchema;

const organisationSchema = z.object({
  id: ulid,
  name: z.string(),
  kind: z.string().min(1),
  status: z.string().min(1),
  contact_phone: z.string().nullable().optional(),
  pan_number: z.string().nullable().optional(),
  vat_registered: z.boolean().optional().default(false),
  created_at: z.string().min(1),
  address: z
    .object({
      province: z.string().nullable().optional(),
      district: z.string().nullable().optional(),
      municipality: z.string().nullable().optional(),
      ward: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

const mySchoolSchema = z.object({
  organisation_id: ulid,
  name: z.string().min(1),
  kind: z.string().min(1),
  status: z.string().min(1),
  role: z.string().min(1),
  title: z.string().nullable().optional(),
  joined_at: z.string().min(1),
});

const memberSchema = z.object({
  user_id: ulid,
  name: z.string(),
  roles: z.array(z.string()),
  title: z.string().nullable().optional(),
  joined_at: z.string(),
});

export type Member = z.infer<typeof memberSchema>;
export type { MySchool };

function requireData<T>(body: { data?: T } | undefined): T {
  if (!body?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
  return body.data;
}

function nextCursor(
  pagination:
    | components["schemas"]["CursorPagination"]
    | components["schemas"]["OffsetPagination"]
    | null
    | undefined,
): string | null {
  if (!pagination || !("next_cursor" in pagination)) return null;
  return pagination.next_cursor ?? null;
}

function cursorPage<T>(body: { data?: T[]; meta?: { pagination?: unknown } } | undefined) {
  const items = requireData(body);
  const pagination = body?.meta?.pagination as
    components["schemas"]["CursorPagination"] | undefined;
  return { items, nextCursor: nextCursor(pagination) };
}

function parseOrganisation(value: unknown): Organisation {
  const parsed = organisationSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
  return parsed.data;
}

function parseMember(value: unknown): Member {
  const parsed = memberSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
  return parsed.data;
}

export const schoolKeys = {
  mine: ["me", "schools"] as const,
  me: ["me"] as const,
  one: (organisationId: string) => ["school", "organisation", organisationId] as const,
  members: (organisationId: string, cursor: string | null) =>
    ["school", "organisation", organisationId, "members", cursor] as const,
};

export function useMe() {
  return useQuery({
    queryKey: schoolKeys.me,
    staleTime: 60_000,
    queryFn: async (): Promise<Me> => {
      const { data } = await api.GET("/api/v1/me");
      return requireData(data);
    },
  });
}

export function useMySchools() {
  return useQuery({
    queryKey: schoolKeys.mine,
    staleTime: LIST_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/me/schools");
      return requireData(data).map((school) => {
        const parsed = mySchoolSchema.safeParse(school);
        if (!parsed.success) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
        return parsed.data as MySchool;
      });
    },
  });
}

export function useOrganisation(organisationId: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolKeys.one(organisationId),
    enabled,
    staleTime: LIST_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}", {
        params: { path: { organisation_id: organisationId } },
      });
      return parseOrganisation(requireData(data));
    },
  });
}

export function useUpdateOrganisation(organisationId: string, saved: SchoolDetailsValues) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: SchoolDetailsValues) => {
      const { data } = await api.PATCH("/api/v1/organisations/{organisation_id}", {
        params: { path: { organisation_id: organisationId } },
        body: changedFields(schoolDetailsBody(values), schoolDetailsBody(saved)),
      });
      return parseOrganisation(requireData(data));
    },
    onSuccess: (organisation) => {
      queryClient.setQueryData(schoolKeys.one(organisationId), organisation);
      void queryClient.invalidateQueries({ queryKey: schoolKeys.mine });
    },
  });
}

export function useMembers(organisationId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: schoolKeys.members(organisationId, null),
    enabled,
    initialPageParam: null as string | null,
    staleTime: LIST_STALE_MS,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/organisations/{organisation_id}/members", {
        params: {
          path: { organisation_id: organisationId },
          query: { limit: 100, ...(pageParam ? { cursor: pageParam } : {}) },
        },
      });
      const page = cursorPage(data);
      return { items: page.items.map(parseMember), nextCursor: page.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useAddMember(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { account: AccountReference; title: string }) => {
      const { data } = await api.POST("/api/v1/organisations/{organisation_id}/members", {
        params: { path: { organisation_id: organisationId } },
        body: {
          ...input.account,
          role: "school_staff",
          title: input.title === "" ? null : input.title,
        },
      });
      return requireData(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["school", "organisation", organisationId, "members"],
      });
    },
  });
}

export function useRemoveMember(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await api.DELETE("/api/v1/organisations/{organisation_id}/members/{user_id}", {
        params: { path: { organisation_id: organisationId, user_id: userId } },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["school", "organisation", organisationId, "members"],
      });
    },
  });
}

type AccountReference = { user_id: string } | { identifier: string };

/** An account id, or a phone or email the server resolves; null when it is neither. */
export function accountReference(account: string): AccountReference | null {
  const trimmed = account.trim();
  if (ulid.safeParse(trimmed).success) return { user_id: trimmed };
  const identifier = normaliseIdentifier(trimmed);
  if (!identifier || identifier.kind === "username") return null;
  return { identifier: identifier.value };
}

export function canDoLabel(roles: string[]): "everything" | "readOnly" | "mixed" {
  if (roles.includes("school_admin")) return "everything";
  if (roles.length > 0 && roles.every((role) => role === "school_staff")) return "readOnly";
  return "mixed";
}
