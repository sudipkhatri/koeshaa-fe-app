import { z } from "zod";

const ulid = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/, { error: "admin.invalidId" });
const optionalUlid = z.union([z.literal(""), ulid]);

export const leadIdSchema = ulid;

export const leadUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "won", "lost"]),
  assigned_to: optionalUlid,
});

export type LeadUpdateValues = z.infer<typeof leadUpdateSchema>;
