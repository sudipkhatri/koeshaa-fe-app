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

export const mfaSetupPasswordSchema = z.object({ currentPassword });
export type MfaSetupPasswordValues = z.infer<typeof mfaSetupPasswordSchema>;

export const mfaDisableSchema = z
  .object({
    method: z.enum(["password", "code"]),
    secret: z.string(),
  })
  .superRefine((values, context) => {
    const valid =
      values.method === "code"
        ? /^\d{6}$/.test(values.secret.trim()) || values.secret.trim().length >= 8
        : values.secret.trim().length > 0;
    if (!valid) {
      context.addIssue({
        code: "custom",
        path: ["secret"],
        message: values.method === "code" ? "code.invalid" : "identifier.required",
      });
    }
  });
export type MfaDisableValues = z.infer<typeof mfaDisableSchema>;
