"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";

import { requireData } from "@/lib/pagination";

type Schemas = components["schemas"];
type Created = Schemas["CreatedRead"];

/** Who checked the item off the platform; the server then creates its review already approved. */
export type SignOff = Required<
  Pick<Schemas["ChapterCreate"], "signed_off_by" | "sign_off_reference">
>;

/** Every create joins (or opens) the subject's release, so its counts change. */
function useRefreshReleases() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "content", "releases"] });
  };
}

export function useCreateChapter() {
  const onSuccess = useRefreshReleases();
  return useMutation({
    mutationFn: async (body: Schemas["ChapterCreate"]): Promise<Created> => {
      const { data } = await api.POST("/api/v1/content/chapters", { body });
      return requireData(data);
    },
    onSuccess,
  });
}

export function useCreateTopic() {
  const onSuccess = useRefreshReleases();
  return useMutation({
    mutationFn: async (body: Schemas["TopicCreate"]): Promise<Created> => {
      const { data } = await api.POST("/api/v1/content/topics", { body });
      return requireData(data);
    },
    onSuccess,
  });
}

export function useCreateIdea() {
  const onSuccess = useRefreshReleases();
  return useMutation({
    mutationFn: async (body: Schemas["ConceptCreate"]): Promise<Created> => {
      const { data } = await api.POST("/api/v1/content/concepts", { body });
      return requireData(data);
    },
    onSuccess,
  });
}

export function useCreateQuestion() {
  const onSuccess = useRefreshReleases();
  return useMutation({
    mutationFn: async (body: Schemas["QuestionCreate"]): Promise<Created> => {
      const { data } = await api.POST("/api/v1/content/questions", { body });
      return requireData(data);
    },
    onSuccess,
  });
}
