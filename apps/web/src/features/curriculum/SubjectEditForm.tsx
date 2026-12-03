"use client";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { subjectEditSchema, type SubjectEditValues } from "./subject-schemas";
import { useUpdateSubject } from "./subjects-api";

type Subject = components["schemas"]["SubjectListRead"] | components["schemas"]["SubjectRead"];

export function SubjectEditForm({ subject, onDone }: { subject: Subject; onDone: () => void }) {
  const { locale, translate } = useMessages();
  const update = useUpdateSubject(subject.id);
  const form = useForm<SubjectEditValues>({
    resolver: zodResolver(subjectEditSchema),
    defaultValues: {
      name: subject.name,
      order: String(subject.curriculum_order),
    },
  });
  const errors = form.formState.errors;

  return (
    <form
      noValidate
      aria-label={translate("admin.editSubject")}
      className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await update.mutateAsync(values);
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <AdminTextInput
        label={translate("admin.name")}
        error={fieldText(errors.name?.message, translate)}
        {...form.register("name")}
      />
      <div className="flex flex-wrap gap-4">
        <p className="w-full text-caption sm:w-45">
          <span className="text-admin-soft">{translate("admin.code")}</span> {subject.code}
        </p>
        <AdminTextInput
          label={translate("admin.order")}
          inputMode="numeric"
          className="w-full sm:w-32"
          error={fieldText(errors.order?.message, translate)}
          {...form.register("order")}
        />
      </div>
      <p className="text-caption text-admin-soft">{translate("admin.subjectCodeFixed")}</p>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <AdminButton type="submit" pending={form.formState.isSubmitting}>
          {translate(errors.root?.type === "offline" ? "common.noConnection" : "admin.save")}
        </AdminButton>
        <AdminButton type="button" tone="quiet" onClick={onDone}>
          {translate("admin.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
