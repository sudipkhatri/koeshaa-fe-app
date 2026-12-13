"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { FormAlert } from "@/components/admin/FormAlert";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import { MfaDisableCard } from "./MfaDisableCard";
import { MfaSetupCard } from "./MfaSetupCard";
import { authenticatorSchema, type AuthenticatorValues } from "./schemas";
import { useNewRecoveryCodes } from "./security-api";

export function AuthenticatorPanel({
  mfaEnabled,
  canDisable,
}: {
  mfaEnabled: boolean;
  canDisable: boolean;
}) {
  const { translate } = useMessages();
  if (!mfaEnabled) {
    return <MfaSetupCard />;
  }
  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label={translate(mfaEnabled ? "account.mfaOnTitle" : "account.mfaOffTitle")}
        className={`flex items-start gap-4 rounded-2xl border px-5 py-4 ${mfaEnabled ? "border-success/40 bg-success-tint" : "border-danger/40 bg-danger-tint"}`}
      >
        <span
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${mfaEnabled ? "bg-success text-on-danger-fill" : "bg-danger-fill text-on-danger-fill"}`}
        >
          <AdminIcon name={mfaEnabled ? "check" : "alert"} className="size-5" />
        </span>
        <div className="min-w-0">
          <h2
            className={`text-body font-semibold ${mfaEnabled ? "text-on-success-tint" : "text-on-danger-tint"}`}
          >
            {translate(mfaEnabled ? "account.mfaOnTitle" : "account.mfaOffTitle")}
          </h2>
          <p
            className={`text-caption ${mfaEnabled ? "text-on-success-tint" : "text-on-danger-tint"}`}
          >
            {translate(canDisable ? "account.mfaOnOptionalBody" : "account.mfaOnBody")}
          </p>
        </div>
      </section>
      <RecoveryCodesCard />
      {canDisable ? <MfaDisableCard /> : null}
      <AccountCard title={translate("account.lostTitle")} body={translate("account.lostBody")} />
    </div>
  );
}

function RecoveryCodesCard() {
  const { locale, translate } = useMessages();
  const generate = useNewRecoveryCodes();
  const [asking, setAsking] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const form = useForm<AuthenticatorValues>({
    resolver: zodResolver(authenticatorSchema),
    defaultValues: { code: "" },
  });
  const errors = form.formState.errors;

  return (
    <AccountCard
      title={translate("account.recoveryTitle")}
      body={translate("account.recoveryBody")}
    >
      {codes ? (
        <div className="flex flex-col gap-3">
          <p className="text-caption text-admin-soft">{translate("auth.backupOnce")}</p>
          <ul aria-label={translate("account.recoveryTitle")} className="grid grid-cols-2 gap-2">
            {codes.map((code, index) => (
              <li key={code}>
                <code className="block rounded-lg bg-admin-page px-3 py-2 font-mono text-caption break-all">
                  <span className="sr-only">{translate("auth.backupItem", { n: index + 1 })} </span>
                  {code}
                </code>
              </li>
            ))}
          </ul>
          <div>
            <AdminButton tone="quiet" onClick={() => setCodes(null)}>
              {translate("auth.backupSaved")}
            </AdminButton>
          </div>
        </div>
      ) : asking ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={form.handleSubmit(async (values) => {
            try {
              setCodes(await generate.mutateAsync(values.code));
              setAsking(false);
              form.reset();
            } catch (error) {
              recordFormFailure(error, form.setError, translate, locale);
            }
          })}
        >
          <AdminTextInput
            label={translate("account.authenticatorCode")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={fieldText(errors.code?.message, translate)}
            {...form.register("code")}
          />
          <FormAlert message={errors.root?.message} />
          <div className="flex flex-wrap gap-2.5">
            <AdminButton type="submit" pending={form.formState.isSubmitting}>
              {translate(
                errors.root?.type === "offline" ? "common.noConnection" : "account.generate",
              )}
            </AdminButton>
            <AdminButton tone="quiet" onClick={() => setAsking(false)}>
              {translate("account.cancel")}
            </AdminButton>
          </div>
        </form>
      ) : (
        <div>
          <AdminButton tone="quiet" onClick={() => setAsking(true)}>
            {translate("account.generateCodes")}
          </AdminButton>
        </div>
      )}
    </AccountCard>
  );
}
