"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";

type DocumentCreate = components["schemas"]["DocumentCreate"];
type DocumentRead = components["schemas"]["DocumentRead"];

export const documentKeys = {
  one: (documentId: string) => ["documents", documentId] as const,
};

export function useRequestDocument() {
  return useMutation({
    mutationFn: async (body: DocumentCreate): Promise<DocumentRead> => {
      const { data } = await api.POST("/api/v1/documents", { body });
      return requireData(data);
    },
  });
}

export function useDocument(documentId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: documentKeys.one(documentId ?? ""),
    enabled: enabled && Boolean(documentId),
    staleTime: LIST_STALE_MS,
    refetchInterval: (query) => (query.state.data?.status === "queued" ? 2_000 : false),
    queryFn: async (): Promise<DocumentRead> => {
      const { data } = await api.GET("/api/v1/documents/{document_id}", {
        params: { path: { document_id: documentId! } },
      });
      return requireData(data);
    },
  });
}
