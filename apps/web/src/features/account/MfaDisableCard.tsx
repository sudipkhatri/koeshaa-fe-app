"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { FormAlert } from "@/components/admin/FormAlert";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import { mfaDisableSchema, type MfaDisableValues } from "./schemas";
import { useDisableMfa } from "./security-api";

export function MfaDisableCard() {
  const { locale, translate } = useMessages();
  const disable = useDisableMfa();
  const [asking, setAsking] = useState(false);
  const form = useForm<MfaDisableValues>({
    resolver: zodResolver(mfaDisableSchema),
    defaultValues: { method: "password", secret: "" },
  });
  const errors = form.formState.errors;
  const method = useWatch({ control: form.control, name: "method" });

  if (!asking) {
    return (
      <AccountCard
        title={translate("account.mfaDisableTitle")}
        body={translate("account.mfaDisableBody")}
      >
        <AdminButton tone="quiet" onClick={() => setAsking(true)}>
          {translate("account.mfaDisable")}
        </AdminButton>
      </AccountCard>
    );
  }

  return (
    <AccountCard
      title={translate("account.mfaDisableTitle")}
      body={translate("account.mfaDisableBody")}
    >
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await disable.mutateAsync(
              values.method === "code"
                ? { code: values.secret, password: null }
                : { password: values.secret, code: null },
            );
            setAsking(false);
            form.reset();
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        <AdminTextInput
          label={translate(
            method === "code" ? "account.authenticatorCode" : "account.currentPassword",
          )}
          type={method === "code" ? "text" : "password"}
          inputMode={method === "code" ? "numeric" : undefined}
          autoComplete={method === "code" ? "one-time-code" : "current-password"}
          maxLength={method === "code" ? 6 : undefined}
          error={fieldText(errors.secret?.message, translate)}
          {...form.register("secret")}
        />
        <FormAlert message={errors.root?.message} />
        <div className="flex flex-wrap gap-2.5">
          <AdminButton type="submit" pending={form.formState.isSubmitting}>
            {translate(
              errors.root?.type === "offline" ? "common.noConnection" : "account.mfaDisable",
            )}
          </AdminButton>
          <AdminButton
            type="button"
            tone="quiet"
            onClick={() => {
              form.setValue("method", method === "code" ? "password" : "code");
              form.setValue("secret", "");
              form.clearErrors();
            }}
          >
            {translate(method === "code" ? "account.mfaUsePassword" : "account.mfaUseCode")}
          </AdminButton>
          <AdminButton
            type="button"
            tone="quiet"
            onClick={() => {
              setAsking(false);
              form.reset();
            }}
          >
            {translate("account.cancel")}
          </AdminButton>
        </div>
      </form>
    </AccountCard>
  );
}
