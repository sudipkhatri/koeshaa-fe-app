"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { useUpdateProfile, type User } from "./api";
import { profileSchema, type ProfileValues } from "./schemas";

function initialValues(user: User): ProfileValues {
  return { name: user.name, locale: user.locale === "ne" ? "ne" : "en" };
}

export function ProfileForm({ user }: { user: User }) {
  const { locale, translate, choose } = useMessages();
  const saved = initialValues(user);
  const update = useUpdateProfile(saved);
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: saved,
  });
  const chosen = useWatch({ control: form.control, name: "locale" });
  const errors = form.formState.errors;
  const staff = user.account_kind === "staff";

  return (
    <section className="flex flex-col gap-4.5 rounded-xl border border-admin-border bg-admin-surface px-6 py-5.5">
      <h2 className="text-body font-semibold">{translate("account.profileTitle")}</h2>
      <form
        noValidate
        className="flex flex-col gap-4.5"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const saved = await update.mutateAsync(values);
            form.reset(initialValues(saved));
            if (saved.locale === "en" || saved.locale === "ne") choose(saved.locale);
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminTextInput
            label={translate("account.name")}
            autoComplete="name"
            maxLength={120}
            error={fieldText(errors.name?.message, translate)}
            {...form.register("name")}
          />
          <ChoiceField
            label={translate("account.language")}
            value={chosen}
            onChange={(event) =>
              form.setValue("locale", event.target.value === "ne" ? "ne" : "en", {
                shouldDirty: true,
              })
            }
          >
            <option value="en">{translate("auth.english")}</option>
            <option value="ne">{translate("auth.nepali")}</option>
          </ChoiceField>
          <AdminTextInput
            label={translate("account.dateOfBirth")}
            type="date"
            disabled
            readOnly
            value={user.date_of_birth ?? ""}
            hint={staff ? translate("account.dobStaff") : undefined}
          />
        </div>
        {errors.root?.message ? (
          <p role="alert" className="text-caption text-admin-danger">
            {errors.root.message}
          </p>
        ) : null}
        {update.isSuccess && !form.formState.isDirty ? (
          <p role="status" className="text-caption text-admin-soft">
            {translate("account.saved")}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          <AdminButton type="submit" size="lg" pending={form.formState.isSubmitting}>
            {translate(errors.root?.type === "offline" ? "common.noConnection" : "account.save")}
          </AdminButton>
          <AdminButton
            type="button"
            tone="quiet"
            size="lg"
            disabled={!form.formState.isDirty}
            onClick={() => form.reset(initialValues(user))}
          >
            {translate("account.cancel")}
          </AdminButton>
        </div>
      </form>
    </section>
  );
}
