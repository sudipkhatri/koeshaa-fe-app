import { ApiError } from "@keoshaa/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { isMockMode } from "@/lib/config";
import { keys } from "@/lib/query";

import { withSubjectRestored, withSubjectStarred, type HomeRead } from "./home-subjects";

/** Progress changes as the student learns, so Home is refreshed often. */
const HOME_STALE_MS = 30_000;

export function useHome() {
  const api = useApi();
  return useQuery({
    queryKey: keys.home,
    enabled: !isMockMode() && api !== null,
    staleTime: HOME_STALE_MS,
    queryFn: async (): Promise<HomeRead> => {
      if (!api) throw new Error("no api");
      const { data } = await api.GET("/api/v1/me/home");
      if (!data?.data) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      return data.data;
    },
  });
}

/**
 * Stars or unstars a subject straight away. A refused request puts back only that subject, so
 * other taps still in flight keep their change; Home is refetched once the last one settles.
 */
export function useSetSubjectStarred({ onFailure }: { onFailure: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: keys.starredSubjects,
    mutationFn: async ({ subjectId, starred }: { subjectId: string; starred: boolean }) => {
      if (!api) throw new Error("no api");
      const request = { params: { path: { subject_id: subjectId } } };
      if (starred) await api.PUT("/api/v1/me/starred-subjects/{subject_id}", request);
      else await api.DELETE("/api/v1/me/starred-subjects/{subject_id}", request);
    },
    onMutate: async ({ subjectId, starred }) => {
      await queryClient.cancelQueries({ queryKey: keys.home });
      const homeBefore = queryClient.getQueryData<HomeRead>(keys.home);
      if (homeBefore) {
        queryClient.setQueryData(keys.home, withSubjectStarred(homeBefore, subjectId, starred));
      }
      return { subjectBefore: homeBefore?.subjects.find((subject) => subject.id === subjectId) };
    },
    onError: (_error, _variables, context) => {
      onFailure();
      const subjectBefore = context?.subjectBefore;
      if (!subjectBefore) return;
      queryClient.setQueryData<HomeRead>(
        keys.home,
        (home) => home && withSubjectRestored(home, subjectBefore),
      );
    },
    onSettled: () => {
      const othersPending = queryClient.isMutating({ mutationKey: keys.starredSubjects }) > 1;
      if (!othersPending) void queryClient.invalidateQueries({ queryKey: keys.home });
    },
  });
}
