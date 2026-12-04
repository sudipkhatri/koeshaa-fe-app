import { z } from "zod";

const httpUrl = z
  .string()
  .trim()
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { error: "admin.invalidUrl" },
  );

export const webhookCreateSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(100),
  url: httpUrl,
  format: z.enum(["generic", "slack", "teams"]),
  events: z.string().trim().min(1, { error: "admin.eventsRequired" }),
});

export type WebhookCreateValues = z.infer<typeof webhookCreateSchema>;

export function eventNames(value: string): string[] {
  return value
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}
