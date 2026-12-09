"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { normaliseIdentifier } from "@keoshaa/core";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { useSaveMethod, useSendMethodCode, type Identifier } from "./api";
import { methodLabel } from "./method-columns";
import { methodSchema, type MethodValues } from "./schemas";
import { useCountdown } from "./useCountdown";

const RESEND_SECONDS = 60;

function contactValue(raw: string): string | null {
  const parsed = normaliseIdentifier(raw);
  return parsed && (parsed.kind === "phone" || parsed.kind === "email") ? parsed.value : null;
}

/** Adds a phone or email, or replaces `replacing` with one. */
const METHOD_FIELDS = { identifier: "contact", value: "contact" } as const;

export function MethodForm({
  replacing,
  onDone,
}: {
  replacing: Identifier | null;
  onDone: () => void;
}) {
  const { locale, translate } = useMessages();
  const send = useSendMethodCode();
  const save = useSaveMethod(replacing?.id ?? null);
  const countdown = useCountdown(RESEND_SECONDS);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sendError, setSendError] = useState("");
  const form = useForm<MethodValues>({
    resolver: zodResolver(methodSchema),
    defaultValues: { contact: "", code: "", currentPassword: "" },
  });
  const errors = form.formState.errors;

  const sendCode = async () => {
    setSendError("");
    const identifier = contactValue(form.getValues("contact"));
    if (!identifier) {
      form.setError("contact", { message: "account.contactInvalid" });
      return;
    }
    form.clearErrors("contact");
    try {
      const sent = await send.mutateAsync(identifier);
      setSentTo(sent.sent_to);
      countdown.start();
    } catch (error) {
      setSendError(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  };

  const title = replacing
    ? translate("account.replaceTitle", { value: methodLabel(replacing) })
    : translate("account.addTitle");

  return (
    <form
      noValidate
      aria-label={title}
      className="flex flex-col gap-3.5 border-t border-admin-rule px-6 py-4.5"
      onSubmit={form.handleSubmit(async (values) => {
        const identifier = contactValue(values.contact);
        if (!identifier) {
          form.setError("contact", { message: "account.contactInvalid" });
          return;
        }
        if (!sentTo) {
          form.setError("code", { message: "account.sendFirst" });
          return;
        }
        try {
          await save.mutateAsync({ ...values, identifier });
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale, METHOD_FIELDS);
        }
      })}
    >
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-caption text-admin-soft">
          {translate(replacing ? "account.replaceBody" : "account.addBody")}
        </p>
      </div>
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end">
        <AdminTextInput
          label={translate("account.contact")}
          autoComplete="off"
          className="grow"
          error={fieldText(errors.contact?.message, translate)}
          {...form.register("contact")}
        />
        <AdminButton
          tone="quiet"
          pending={send.isPending}
          disabled={countdown.left > 0}
          onClick={() => void sendCode()}
        >
          {countdown.left > 0
            ? translate("code.resendIn", { time: `${countdown.left}s` })
            : translate("account.send")}
        </AdminButton>
      </div>
      {sentTo ? (
        <p role="status" className="text-caption text-admin-soft">
          {translate("account.codeSent", { to: sentTo })}
        </p>
      ) : null}
      {sendError ? (
        <p role="alert" className="text-caption text-admin-danger">
          {sendError}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <AdminTextInput
          label={translate("account.code")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          error={fieldText(errors.code?.message, translate)}
          {...form.register("code")}
        />
        <AdminTextInput
          label={translate("account.currentPassword")}
          type="password"
          autoComplete="current-password"
          error={fieldText(errors.currentPassword?.message, translate)}
          {...form.register("currentPassword")}
        />
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <AdminButton type="submit" pending={form.formState.isSubmitting}>
          {translate(
            errors.root?.type === "offline"
              ? "common.noConnection"
              : replacing
                ? "account.confirmReplace"
                : "account.confirmAdd",
          )}
        </AdminButton>
        <AdminButton tone="quiet" onClick={onDone}>
          {translate("account.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
