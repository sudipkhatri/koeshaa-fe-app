"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import { FormAlert } from "@/components/admin/FormAlert";
import { passwordChangeSchema, type PasswordChangeValues } from "./schemas";
import { useChangePassword } from "./security-api";

export function PasswordForm() {
  const { locale, translate } = useMessages();
  const change = useChangePassword();
  const form = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const errors = form.formState.errors;

  return (
    <AccountCard
      title={translate("account.passwordTitle")}
      body={translate("account.passwordBody")}
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await change.mutateAsync(values);
            form.reset();
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminTextInput
            label={translate("account.currentPassword")}
            type="password"
            autoComplete="current-password"
            error={fieldText(errors.currentPassword?.message, translate)}
            {...form.register("currentPassword")}
          />
          <AdminTextInput
            label={translate("account.newPassword")}
            type="password"
            autoComplete="new-password"
            hint={translate("account.newPasswordHint")}
            error={fieldText(errors.newPassword?.message, translate)}
            {...form.register("newPassword")}
          />
        </div>
        <FormAlert message={errors.root?.message} />
        {change.isSuccess && !form.formState.isDirty ? (
          <p role="status" className="text-caption text-admin-soft">
            {translate("account.passwordChanged")}
          </p>
        ) : null}
        <div>
          <AdminButton type="submit" pending={form.formState.isSubmitting}>
            {translate(
              errors.root?.type === "offline" ? "common.noConnection" : "account.changePassword",
            )}
          </AdminButton>
        </div>
      </form>
    </AccountCard>
  );
}
