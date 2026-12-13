"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { trackTask } from "@/lib/background-tasks";

export type BulkAccountAction = "resume" | "mfaReset" | "endSessions";
export type ConfirmedAccountAction = Exclude<BulkAccountAction, "resume">;

export function needsConfirmation(action: BulkAccountAction): action is ConfirmedAccountAction {
  return action !== "resume";
}

async function runOne(action: BulkAccountAction, userId: string): Promise<void> {
  const params = { path: { user_id: userId } };
  if (action === "resume") await api.POST("/api/v1/users/{user_id}/resume", { params });
  else if (action === "mfaReset") await api.POST("/api/v1/users/{user_id}/mfa/reset", { params });
  else await api.POST("/api/v1/users/{user_id}/sessions/end", { params });
}

/** Runs one account action for every selected account, one request each, as a background task. */
export function useBulkAccountAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      action: BulkAccountAction;
      ids: string[];
      label: string;
      messages: { done: string; failed: string };
    }) =>
      trackTask(
        { kind: "bulk", label: vars.label, total: vars.ids.length },
        async () => {
          for (const id of vars.ids) await runOne(vars.action, id);
        },
        vars.messages,
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin", "accounts"] }),
  });
}
