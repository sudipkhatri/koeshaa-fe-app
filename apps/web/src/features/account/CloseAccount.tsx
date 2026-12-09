"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import { FormAlert } from "@/components/admin/FormAlert";
import { closeSchema, type CloseValues } from "./schemas";
import { useCloseAccount, useSendCloseCode } from "./security-api";

/** `canUseCode`: the account has an email or phone, where the server sends the close code. */
export function CloseAccount({
  canUseCode,
  onClosed,
}: {
  canUseCode: boolean;
  onClosed: () => void;
}) {
  const { locale, translate } = useMessages();
  const close = useCloseAccount();
  const sendCode = useSendCloseCode();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<CloseValues>({
    resolver: zodResolver(closeSchema),
    defaultValues: { method: "password", secret: "" },
  });
  const method = useWatch({ control: form.control, name: "method" });
  const errors = form.formState.errors;
  const sendFailure = sendCode.error
    ? errorMessage(sendCode.error, translate, (seconds) => formatRetryTime(seconds, locale))
    : undefined;

  const switchToCode = async () => {
    try {
      const sent = await sendCode.mutateAsync();
      setSentTo(sent.sent_to);
      form.reset({ method: "code", secret: "" });
    } catch {
      return;
    }
  };

  return (
    <AccountCard title={translate("account.closeTitle")} body={translate("account.closeBody")}>
      <form
        noValidate
        className="flex flex-col gap-3.5"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await close.mutateAsync(values);
            onClosed();
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        {method === "code" ? (
          <>
            {sentTo ? (
              <p role="status" className="text-caption text-admin-soft">
                {translate("account.codeSent", { to: sentTo })}
              </p>
            ) : null}
            <AdminTextInput
              key="code"
              label={translate("account.closeCode")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="sm:max-w-80"
              error={fieldText(errors.secret?.message, translate)}
              {...form.register("secret")}
            />
          </>
        ) : (
          <AdminTextInput
            key="password"
            label={translate("account.closeWithPassword")}
            type="password"
            autoComplete="current-password"
            className="sm:max-w-80"
            error={fieldText(errors.secret?.message, translate)}
            {...form.register("secret")}
          />
        )}
        <FormAlert message={errors.root?.message ?? sendFailure} />
        <div className="flex flex-wrap items-center gap-3">
          <AdminButton type="submit" tone="danger" pending={form.formState.isSubmitting}>
            {translate(
              errors.root?.type === "offline" ? "common.noConnection" : "account.closeAction",
            )}
          </AdminButton>
          {method === "code" ? (
            <AdminButton
              tone="quiet"
              onClick={() => form.reset({ method: "password", secret: "" })}
            >
              {translate("account.closeUsePassword")}
            </AdminButton>
          ) : canUseCode ? (
            <AdminButton
              tone="quiet"
              pending={sendCode.isPending}
              onClick={() => void switchToCode()}
            >
              {translate("account.closeUseCode")}
            </AdminButton>
          ) : null}
        </div>
      </form>
    </AccountCard>
  );
}
