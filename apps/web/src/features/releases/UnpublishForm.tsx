"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";

import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { useUnpublishRelease } from "./releases-api";
import { unpublishSchema, type UnpublishValues } from "./releases-schemas";

export function UnpublishForm({
  releaseId,
  subjectId,
  version,
  onDone,
}: {
  releaseId: string;
  subjectId: string;
  version: number;
  onDone: () => void;
}) {
  const { locale, translate } = useMessages();
  const reasonId = useId();
  const reasonErrorId = `${reasonId}-error`;
  const unpublish = useUnpublishRelease();
  const form = useForm<UnpublishValues>({
    resolver: zodResolver(unpublishSchema),
    defaultValues: { reason: "" },
  });
  const errors = form.formState.errors;
  const reasonError = fieldText(errors.reason?.message, translate);

  return (
    <form
      noValidate
      aria-label={translate("admin.unpublishVersion", { version: String(version) })}
      className="mt-2 flex w-full max-w-105 flex-col gap-3 rounded-xl border border-admin-danger-line bg-admin-danger-soft p-3.5 text-left"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await unpublish.mutateAsync({
            releaseId,
            subjectId,
            reason: values.reason,
          });
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <p className="text-caption text-admin-danger">{translate("admin.unpublishHelp")}</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={reasonId} className="text-caption font-semibold">
          {translate("admin.unpublishReason")}
        </label>
        <textarea
          id={reasonId}
          rows={3}
          className="min-h-20 w-full rounded-square border border-admin-border bg-admin-subtle px-3 py-2 text-caption text-admin-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          aria-invalid={Boolean(reasonError)}
          aria-describedby={reasonError ? reasonErrorId : undefined}
          {...form.register("reason")}
        />
        {reasonError ? (
          <span id={reasonErrorId} role="alert" className="text-caption text-admin-danger">
            {reasonError}
          </span>
        ) : null}
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <AdminButton type="submit" tone="danger" size="sm" pending={form.formState.isSubmitting}>
          {translate(errors.root?.type === "offline" ? "common.noConnection" : "admin.unpublishIt")}
        </AdminButton>
        <AdminButton type="button" tone="quiet" size="sm" onClick={onDone}>
          {translate("admin.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
