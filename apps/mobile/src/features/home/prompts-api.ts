import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@keoshaa/api-client";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

import type { Profile } from "@/features/me/api";

export type PromptKind = components["schemas"]["PromptKind"];

export interface HomePrompt {
  prompt: PromptKind;
  academicYearId: string;
  academicYearLabel: string;
}

let mockOpen: HomePrompt[] = [
  {
    prompt: "second_device",
    academicYearId: "01J9Z8Y7X6W5V4T3S2R1Q0P9N8",
    academicYearLabel: "2083",
  },
];

function mapPrompt(row: components["schemas"]["PromptRead"]): HomePrompt {
  return {
    prompt: row.prompt,
    academicYearId: row.academic_year_id,
    academicYearLabel: row.academic_year_label,
  };
}

function dropOpen(prompt: PromptKind) {
  mockOpen = mockOpen.filter((item) => item.prompt !== prompt);
}

/** The nudge Home shows: an open prompt, else the second-device notice from `GET /me`. */
export function homePrompt(
  open: readonly HomePrompt[] | undefined,
  secondDeviceNotice: boolean,
): HomePrompt | undefined {
  const listed = open?.[0];
  if (listed || !secondDeviceNotice) return listed;
  return { prompt: "second_device", academicYearId: "", academicYearLabel: "" };
}

/** `GET /me/prompts` answers students only. */
export function useOpenPrompts(enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: keys.prompts,
    enabled,
    staleTime: 30_000,
    queryFn: async (): Promise<HomePrompt[]> => {
      if (!api) return mockOpen;
      const { data } = await api.GET("/api/v1/me/prompts");
      return (data?.data ?? []).map(mapPrompt);
    },
  });
}

export function useDismissPrompt() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (prompt: PromptKind) => {
      if (api) {
        await api.PUT("/api/v1/me/prompts/{prompt}/dismiss", {
          params: { path: { prompt } },
        });
      } else {
        dropOpen(prompt);
      }
    },
    onSuccess: (_data, prompt) => {
      queryClient.setQueryData<HomePrompt[]>(keys.prompts, (list) =>
        list?.filter((item) => item.prompt !== prompt),
      );
      if (prompt === "second_device") {
        queryClient.setQueryData<Profile>(keys.me, (me) =>
          me ? { ...me, secondDeviceNotice: false } : me,
        );
      }
      void queryClient.invalidateQueries({ queryKey: keys.prompts });
      void queryClient.invalidateQueries({ queryKey: keys.promptDismissals });
    },
  });
}

/** New-year nudge: dismiss with an explicit reason (account-scoped). */
export function useDismissNewYear() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      academicYearId: string;
      reason: components["schemas"]["DismissReason"];
    }) => {
      if (api) {
        await api.POST("/api/v1/me/prompts/new-year/dismiss", {
          body: { academic_year_id: input.academicYearId, reason: input.reason },
        });
      } else {
        dropOpen("new_year");
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<HomePrompt[]>(keys.prompts, (list) =>
        list?.filter((item) => item.prompt !== "new_year"),
      );
      void queryClient.invalidateQueries({ queryKey: keys.prompts });
      void queryClient.invalidateQueries({ queryKey: keys.promptDismissals });
    },
  });
}
