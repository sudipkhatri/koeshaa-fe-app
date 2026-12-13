"use client";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { FormAlert } from "@/components/admin/FormAlert";
import { AuthenticatorKey } from "@/features/session";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import {
  authenticatorSchema,
  mfaSetupSchema,
  type AuthenticatorValues,
  type MfaSetupValues,
} from "./schemas";
import { useEnableMfa, useSetupMfa } from "./security-api";

type MfaSetup = components["schemas"]["MfaSetupRead"];

export function MfaSetupCard() {
  const { locale, translate } = useMessages();
  const setup = useSetupMfa();
  const enable = useEnableMfa();
  const [pending, setPending] = useState<MfaSetup | null>(null);
  const [recovery, setRecovery] = useState<string[] | null>(null);

  const passwordForm = useForm<MfaSetupValues>({
    resolver: zodResolver(mfaSetupSchema),
    defaultValues: { currentPassword: "" },
  });
  const codeForm = useForm<AuthenticatorValues>({
    resolver: zodResolver(authenticatorSchema),
    defaultValues: { code: "" },
  });

  if (recovery) {
    return (
      <AccountCard
        title={translate("account.mfaEnabledTitle")}
        body={translate("account.mfaEnabledBody")}
      >
        <p className="text-caption text-admin-soft">{translate("auth.backupOnce")}</p>
        <ul aria-label={translate("account.recoveryTitle")} className="grid grid-cols-2 gap-2">
          {recovery.map((code, index) => (
            <li key={code}>
              <code className="block rounded-lg bg-admin-page px-3 py-2 font-mono text-caption break-all">
                <span className="sr-only">{translate("auth.backupItem", { n: index + 1 })} </span>
                {code}
              </code>
            </li>
          ))}
        </ul>
        <AdminButton tone="quiet" onClick={() => setRecovery(null)}>
          {translate("auth.backupSaved")}
        </AdminButton>
      </AccountCard>
    );
  }

  if (pending) {
    const errors = codeForm.formState.errors;
    return (
      <AccountCard
        title={translate("account.mfaSetupTitle")}
        body={translate("account.mfaSetupBody")}
      >
        <AuthenticatorKey secret={pending.secret} uri={pending.otpauth_uri} />
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={codeForm.handleSubmit(async (values) => {
            try {
              const enabled = await enable.mutateAsync(values.code);
              setRecovery(enabled.recovery_codes);
              setPending(null);
              codeForm.reset();
            } catch (error) {
              recordFormFailure(error, codeForm.setError, translate, locale);
            }
          })}
        >
          <AdminTextInput
            label={translate("account.authenticatorCode")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={fieldText(errors.code?.message, translate)}
            {...codeForm.register("code")}
          />
          <FormAlert message={errors.root?.message} />
          <div className="flex flex-wrap gap-2.5">
            <AdminButton type="submit" pending={codeForm.formState.isSubmitting}>
              {translate(
                errors.root?.type === "offline" ? "common.noConnection" : "account.mfaEnable",
              )}
            </AdminButton>
            <AdminButton
              type="button"
              tone="quiet"
              onClick={() => {
                setPending(null);
                codeForm.reset();
              }}
            >
              {translate("account.cancel")}
            </AdminButton>
          </div>
        </form>
      </AccountCard>
    );
  }

  const errors = passwordForm.formState.errors;
  return (
    <AccountCard title={translate("account.mfaOffTitle")} body={translate("account.mfaOffBody")}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={passwordForm.handleSubmit(async (values) => {
          try {
            setPending(await setup.mutateAsync(values.currentPassword));
            passwordForm.reset();
          } catch (error) {
            recordFormFailure(error, passwordForm.setError, translate, locale);
          }
        })}
      >
        <AdminTextInput
          label={translate("account.currentPassword")}
          type="password"
          autoComplete="current-password"
          error={fieldText(errors.currentPassword?.message, translate)}
          {...passwordForm.register("currentPassword")}
        />
        <FormAlert message={errors.root?.message} />
        <AdminButton type="submit" pending={passwordForm.formState.isSubmitting}>
          {translate(
            errors.root?.type === "offline" ? "common.noConnection" : "account.mfaStartSetup",
          )}
        </AdminButton>
      </form>
    </AccountCard>
  );
}
