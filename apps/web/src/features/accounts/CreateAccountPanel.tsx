"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@keoshaa/api-client";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { accountCreateSchema, CREATE_ROLES, type AccountCreateValues } from "./account-schemas";
import { normaliseSignIn, signInError, SignInFields } from "./SignInFields";
import { useCreateAccount } from "./accounts-api";
import { OffCanvas, OffCanvasSection } from "@/components/admin/OffCanvas";
import { AdminTextInput } from "@/components/admin/AdminTextInput";

type User = components["schemas"]["UserRead"];

const KINDS = ["member", "staff"] as const;
const LOCALES = ["ne", "en"] as const;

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
    defaultValues: {
      name: "",
      accountKind: "member",
      role: "none",
      locale: "ne",
      dateOfBirth: "",
      identifiers: [{ kind: "phone", value: "", verified: false }],
    },
  });
  const [accountKind, role, newLocale] = useWatch({
    control: form.control,
    name: ["accountKind", "role", "locale"],
  });
  const member = accountKind === "member";
  const errors = form.formState.errors;
  const formId = useId();

  return (
    <OffCanvas
      title={translate("admin.createAccount")}
      defaultWidth={760}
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
        className="flex flex-col gap-4"
        noValidate
        aria-label={translate("admin.createAccount")}
        onSubmit={form.handleSubmit(async (values) => {
          let valid = true;
          const identifiers = values.identifiers.map((item, index) => {
            const value = normaliseSignIn(item.kind, item.value);
            if (!value) {
              valid = false;
              form.setError(`identifiers.${index}.value`, { message: signInError[item.kind] });
            }
            return { ...item, value: value ?? item.value };
          });
          if (!valid) return;
          try {
            onCreated(await create.mutateAsync({ ...values, identifiers }));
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
          {member ? (
            <ChoiceField
              label={translate("admin.newAccountRole")}
              {...form.register("role")}
              value={role}
            >
              {CREATE_ROLES.map((item) => (
                <option key={item} value={item}>
                  {translate(
                    item === "none"
                      ? "admin.createRoleNone"
                      : item === "student"
                        ? "admin.createRoleStudent"
                        : "admin.createRoleParent",
                  )}
                </option>
              ))}
            </ChoiceField>
          ) : null}
          {member ? (
            <AdminTextInput
              label={translate("admin.dateOfBirth")}
              type="date"
              required={role === "student"}
              error={fieldText(errors.dateOfBirth?.message, translate)}
              {...form.register("dateOfBirth")}
            />
          ) : null}
          <ChoiceField
            label={translate("admin.language")}
            {...form.register("locale")}
            value={newLocale}
          >
            {LOCALES.map((item) => (
              <option key={item} value={item}>
                {translate(item === "ne" ? "auth.nepali" : "auth.english")}
              </option>
            ))}
          </ChoiceField>
        </OffCanvasSection>
        <OffCanvasSection
          title={translate("admin.signInsSection")}
          description={translate("admin.signInsHint")}
        >
          <SignInFields form={form} />
        </OffCanvasSection>
      </form>
    </OffCanvas>
  );
}
