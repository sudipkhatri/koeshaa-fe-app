import { codeSchema, passwordSchema } from "@keoshaa/core";
import { z } from "zod";

const currentPassword = z.string().min(1, { error: "account.passwordRequired" }).max(128);

export const profileSchema = z.object({
  name: z.string().trim().min(1, { error: "account.nameRequired" }).max(120),
  locale: z.enum(["en", "ne"]),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const methodSchema = z.object({
  contact: z.string().trim().min(1, { error: "account.contactInvalid" }),
  code: codeSchema,
  currentPassword,
});
export type MethodValues = z.infer<typeof methodSchema>;

export const passwordConfirmSchema = z.object({ currentPassword });
export type PasswordConfirmValues = z.infer<typeof passwordConfirmSchema>;

export const passwordChangeSchema = z.object({ currentPassword, newPassword: passwordSchema });
export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;

export const closeSchema = z
  .object({ method: z.enum(["password", "code"]), secret: z.string() })
  .superRefine((values, context) => {
    const valid =
      values.method === "code"
        ? codeSchema.safeParse(values.secret).success
        : currentPassword.safeParse(values.secret).success;
    if (!valid) {
      context.addIssue({
        code: "custom",
        path: ["secret"],
        message: values.method === "code" ? "code.invalid" : "account.passwordRequired",
      });
    }
  });
export type CloseValues = z.infer<typeof closeSchema>;

export const authenticatorSchema = z.object({ code: codeSchema });
export type AuthenticatorValues = z.infer<typeof authenticatorSchema>;

export const mfaSetupSchema = z.object({ currentPassword });
export type MfaSetupValues = z.infer<typeof mfaSetupSchema>;

export const mfaDisableSchema = z
  .object({
    method: z.enum(["password", "code"]),
    secret: z.string(),
  })
  .superRefine((values, context) => {
    const valid =
      values.method === "code"
        ? codeSchema.safeParse(values.secret).success
        : currentPassword.safeParse(values.secret).success;
    if (!valid) {
      context.addIssue({
        code: "custom",
        path: ["secret"],
        message: values.method === "code" ? "code.invalid" : "account.passwordRequired",
      });
    }
  });
export type MfaDisableValues = z.infer<typeof mfaDisableSchema>;
