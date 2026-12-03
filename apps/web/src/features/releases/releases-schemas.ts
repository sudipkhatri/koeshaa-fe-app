import { z } from "zod";

export const unpublishSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, { error: "admin.unpublishReasonRequired" })
    .max(2000, { error: "admin.unpublishReasonTooLong" }),
});

export type UnpublishValues = z.infer<typeof unpublishSchema>;
