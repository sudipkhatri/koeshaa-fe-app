"use client";

import { normaliseIdentifier, normalisePhone } from "@keoshaa/core";
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ChoiceField } from "@/components/ui/ChoiceField";
import { fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { SIGN_IN_KINDS, type AccountCreateValues } from "./account-schemas";

type Kind = (typeof SIGN_IN_KINDS)[number];

export const signInError = {
  phone: "admin.invalidPhone",
  email: "admin.invalidEmail",
  google: "admin.invalidEmail",
  username: "admin.invalidUsername",
} as const;

const valueLabel = {
  phone: "admin.phoneNumber",
  email: "admin.emailAddress",
  google: "admin.emailAddress",
  username: "admin.username",
} as const;

export function normaliseSignIn(kind: Kind, raw: string): string | null {
  if (kind === "phone") return normalisePhone(raw);
  const parsed = normaliseIdentifier(raw);
  const expected = kind === "google" ? "email" : kind;
  return parsed?.kind === expected ? parsed.value : null;
}

/** The list of sign-ins on the create-account form, with add and remove. */
export function SignInFields({ form }: { form: UseFormReturn<AccountCreateValues> }) {
  const { translate } = useMessages();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "identifiers" });
  const kinds = useWatch({ control: form.control, name: "identifiers" });
  const errors = form.formState.errors.identifiers;

  return (
    <div className="flex flex-col gap-4">
      {fields.map((field, index) => {
        const kind = kinds?.[index]?.kind ?? field.kind;
        return (
          <fieldset
            key={field.id}
            className="grid grid-cols-1 gap-x-5 gap-y-3 rounded-xl border border-admin-border p-4 sm:grid-cols-2"
          >
            <legend className="px-1 text-caption font-medium text-admin-soft">
              {translate("admin.signInNumber", { count: index + 1 })}
            </legend>
            <ChoiceField
              label={translate("admin.signsInWith")}
              {...form.register(`identifiers.${index}.kind`)}
              value={kind}
            >
              {SIGN_IN_KINDS.map((item) => (
                <option key={item} value={item}>
                  {translate(`admin.findByOption.${item}`)}
                </option>
              ))}
            </ChoiceField>
            <AdminTextInput
              label={translate(valueLabel[kind])}
              error={fieldText(errors?.[index]?.value?.message, translate)}
              {...form.register(`identifiers.${index}.value`)}
            />
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <label className="flex items-center gap-2 text-caption">
                <input type="checkbox" {...form.register(`identifiers.${index}.verified`)} />
                {translate("admin.verifiedOutOfBand")}
              </label>
              {fields.length > 1 ? (
                <AdminButton tone="quiet" size="sm" onClick={() => remove(index)}>
                  {translate("admin.remove")}
                </AdminButton>
              ) : null}
            </div>
          </fieldset>
        );
      })}
      {errors?.root?.message || errors?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {fieldText(errors.root?.message ?? errors.message, translate)}
        </p>
      ) : null}
      <div>
        <AdminButton
          tone="quiet"
          size="compact"
          onClick={() => append({ kind: "email", value: "", verified: false })}
        >
          {translate("admin.addSignIn")}
        </AdminButton>
      </div>
    </div>
  );
}
