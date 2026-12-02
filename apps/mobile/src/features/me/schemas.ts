import { detectIdentifier, identifierSchema } from "@keoshaa/core";
import { z } from "zod";

const currentPassword = z.string().min(1, { error: "identifier.required" });

/** Self-serve add: phone or email only (codes go there). */
export const addIdentifierSchema = z
  .object({
    identifier: identifierSchema,
    code: z.string().regex(/^\d{6}$/, { error: "code.invalid" }),
    currentPassword,
  })
  .superRefine((value, ctx) => {
    const kind = detectIdentifier(value.identifier);
    if (kind !== "phone" && kind !== "email") {
      ctx.addIssue({ code: "custom", path: ["identifier"], message: "identifiers.phoneOrEmail" });
    }
  });

export type AddIdentifierValues = z.infer<typeof addIdentifierSchema>;

export const removeIdentifierSchema = z.object({
  currentPassword,
});

export type RemoveIdentifierValues = z.infer<typeof removeIdentifierSchema>;

export const mintBackupSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { error: "code.invalid" }),
});

export type MintBackupValues = z.infer<typeof mintBackupSchema>;
