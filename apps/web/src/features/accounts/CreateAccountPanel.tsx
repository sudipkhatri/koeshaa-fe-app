"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@keoshaa/api-client";
import { normaliseIdentifier, normalisePhone } from "@keoshaa/core";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { accountCreateSchema, type AccountCreateValues } from "./account-schemas";
import { useCreateAccount } from "./accounts-api";
import { OffCanvas, OffCanvasSection } from "@/components/admin/OffCanvas";
import { AdminTextInput } from "@/components/admin/AdminTextInput";

type User = components["schemas"]["UserRead"];

const KINDS = ["member", "staff"] as const;
const IDENTIFIERS = ["phone", "email", "username"] as const;

const identifierError = {
  phone: "admin.invalidPhone",
  email: "admin.invalidEmail",
  username: "admin.invalidUsername",
} as const;

function normalised(kind: AccountCreateValues["identifierKind"], raw: string): string | null {
  if (kind === "phone") return normalisePhone(raw);
  const parsed = normaliseIdentifier(raw);
  return parsed?.kind === kind ? parsed.value : null;
}

/** "Create account" in the side panel; Save in the panel footer submits the form. */
export function CreateAccountPanel({
  onCreated,
  onCancel,
}: {
  onCreated: (user: User) => void;
  onCancel: () => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateAccount();
  const form = useForm<AccountCreateValues>({
    resolver: zodResolver(accountCreateSchema),
    defaultValues: { name: "", accountKind: "member", identifierKind: "phone", identifier: "" },
  });
  const accountKind = useWatch({ control: form.control, name: "accountKind" });
  const identifierKind = useWatch({ control: form.control, name: "identifierKind" });
  const errors = form.formState.errors;
  const formId = useId();

  return (
    <OffCanvas
      title={translate("admin.createAccount")}
      onClose={onCancel}
      formId={formId}
      saveLabel={translate("admin.createAccount")}
      pending={form.formState.isSubmitting}
      footerNote={
        errors.root?.message ? (
          <span role="alert" className="text-admin-danger">
            {errors.root.type === "offline"
              ? translate("common.noConnection")
              : errors.root.message}
          </span>
        ) : null
      }
    >
      <form
        id={formId}
        noValidate
        aria-label={translate("admin.createAccount")}
        onSubmit={form.handleSubmit(async (values) => {
          const identifier = normalised(values.identifierKind, values.identifier);
          if (!identifier) {
            form.setError("identifier", { message: identifierError[values.identifierKind] });
            return;
          }
          try {
            onCreated(await create.mutateAsync({ ...values, identifier, locale }));
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        <OffCanvasSection
          className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2"
          title={translate("admin.accountSection")}
          description={translate("admin.accountSectionHint")}
        >
          <AdminTextInput
            label={translate("admin.name")}
            maxLength={200}
            error={fieldText(errors.name?.message, translate)}
            {...form.register("name")}
          />
          <ChoiceField
            label={translate("admin.accountKind")}
            {...form.register("accountKind")}
            value={accountKind}
          >
            {KINDS.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.userKind.${item}`)}
              </option>
            ))}
          </ChoiceField>
          <ChoiceField
            label={translate("admin.signsInWith")}
            {...form.register("identifierKind")}
            value={identifierKind}
          >
            {IDENTIFIERS.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.findByOption.${item}`)}
              </option>
            ))}
          </ChoiceField>
          <AdminTextInput
            label={translate(
              identifierKind === "phone"
                ? "admin.phoneNumber"
                : identifierKind === "email"
                  ? "admin.emailAddress"
                  : "admin.username",
            )}
            error={fieldText(errors.identifier?.message, translate)}
            {...form.register("identifier")}
          />
        </OffCanvasSection>
      </form>
    </OffCanvas>
  );
}
