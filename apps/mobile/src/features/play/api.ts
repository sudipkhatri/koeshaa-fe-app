import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";
import { useMutation, useQuery } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { isMockMode } from "@/lib/config";
import { keys } from "@/lib/query";

import { playableQuestions, type PlayableQuestion } from "./question";

export type DemoAnswer = components["schemas"]["DemoAnswerIn"];
export type DemoRunResult = components["schemas"]["GameSessionRead"];

export function useDemoQuestions() {
  const api = useApi();
  return useQuery({
    queryKey: keys.playDemo,
    enabled: !isMockMode() && api !== null,
    staleTime: 0,
    queryFn: async (): Promise<PlayableQuestion[]> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/play/demo");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return playableQuestions(data.data.questions);
    },
  });
}

export function useSaveDemoRun() {
  const api = useApi();
  return useMutation({
    mutationFn: async (answers: DemoAnswer[]): Promise<DemoRunResult> => {
      if (!api) throw new Error("no api");
      const { data } = await api.POST("/api/v1/me/play/sessions", {
        body: { mode: "demo", answers },
      });
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}
