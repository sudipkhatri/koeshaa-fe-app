import type { components } from "@keoshaa/api-client";
import { useMutation } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";

export type FeedbackTarget = components["schemas"]["FeedbackTarget"];
export type FeedbackReason = components["schemas"]["FeedbackReason"];

export interface FeedbackInput {
  targetType: FeedbackTarget;
  targetId: string;
  reason: FeedbackReason;
  message: string;
}

export function useSendFeedback() {
  const api = useApi();
  return useMutation({
    mutationFn: async (input: FeedbackInput) => {
      if (!api) return;
      const message = input.message.trim();
      await api.POST("/api/v1/me/feedback", {
        body: {
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason,
          message: message || null,
        },
      });
    },
  });
}
