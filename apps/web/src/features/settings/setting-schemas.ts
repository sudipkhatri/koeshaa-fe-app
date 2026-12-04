import { z } from "zod";

export const settingKeySchema = z.string().trim().min(1).max(128);

export function settingValueSchema(minimum: number, maximum: number) {
  return z.object({
    value: z
      .number({ error: "admin.valueRequired" })
      .int({ error: "admin.valueRequired" })
      .min(minimum, { error: "admin.valueOutOfRange" })
      .max(maximum, { error: "admin.valueOutOfRange" }),
  });
}
