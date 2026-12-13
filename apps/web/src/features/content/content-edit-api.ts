"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";

import { contentKeys } from "./content-api";

type Schemas = components["schemas"];
type BlockCreate = Schemas["BlockCreate"];
type BlockOrder = Schemas["BlockOrder"];
type ExerciseImport = Schemas["ExerciseImport"];
type StepsReplace = Schemas["StepsReplace"];
type EditRequest = Schemas["EditRequest"];
type ContentImportCreate = Schemas["app__domains__content__import_schemas__ImportCreate"];

export const contentEditKeys = {
  import: (importId: string) => ["admin", "content", "imports", importId] as const,
};

function refreshContentTree(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: contentKeys.waiting });
  void queryClient.invalidateQueries({ queryKey: ["admin", "content", "releases"] });
  void queryClient.invalidateQueries({ queryKey: ["admin", "content", "changes"] });
}

export function useAddConceptBlock(conceptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: BlockCreate) => {
      const { data } = await api.POST("/api/v1/content/concepts/{concept_id}/blocks", {
        params: { path: { concept_id: conceptId } },
        body,
      });
      return requireData(data);
    },
    onSuccess: () => refreshContentTree(queryClient),
  });
}

export function useReorderConceptBlocks(conceptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: BlockOrder) => {
      const { data } = await api.PUT("/api/v1/content/concepts/{concept_id}/blocks/order", {
        params: { path: { concept_id: conceptId } },
        body,
      });
      return requireData(data);
    },
    onSuccess: () => refreshContentTree(queryClient),
  });
}

export function useDeleteBlock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (blockId: string) => {
      await api.DELETE("/api/v1/content/blocks/{block_id}", {
        params: { path: { block_id: blockId } },
      });
    },
    onSuccess: () => refreshContentTree(queryClient),
  });
}

export function useReplaceChapterExercise(chapterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: ExerciseImport) => {
      const { data } = await api.POST("/api/v1/content/chapters/{chapter_id}/exercise", {
        params: { path: { chapter_id: chapterId } },
        body,
      });
      return requireData(data);
    },
    onSuccess: () => refreshContentTree(queryClient),
  });
}

export function useReplaceTopicSteps(topicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: StepsReplace) => {
      const { data } = await api.PUT("/api/v1/content/topics/{topic_id}/steps", {
        params: { path: { topic_id: topicId } },
        body,
      });
      return requireData(data);
    },
    onSuccess: () => refreshContentTree(queryClient),
  });
}

export function useEditContentItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      entityType,
      entityId,
      fields,
    }: {
      entityType: "chapter" | "topic" | "concept" | "question";
      entityId: string;
      fields: EditRequest["fields"];
    }) => {
      const { data } = await api.PATCH("/api/v1/content/items/{entity_type}/{entity_id}", {
        params: { path: { entity_type: entityType, entity_id: entityId } },
        body: { fields },
      });
      return requireData(data);
    },
    onSuccess: () => {
      refreshContentTree(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["admin", "content", "changes"] });
    },
  });
}

export function useCreateContentImport() {
  return useMutation({
    mutationFn: async (body: ContentImportCreate) => {
      const { data } = await api.POST("/api/v1/content/imports", { body });
      return requireData(data);
    },
  });
}

export function useContentImport(importId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: contentEditKeys.import(importId ?? ""),
    enabled: enabled && Boolean(importId),
    staleTime: LIST_STALE_MS,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "queued" || status === "running" ? 2_000 : false;
    },
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/content/imports/{import_id}", {
        params: { path: { import_id: importId! } },
      });
      return requireData(data);
    },
  });
}
