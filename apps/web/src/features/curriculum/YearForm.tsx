"use client";

import { useId } from "react";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { OffCanvas } from "@/components/admin/OffCanvas";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useCreateYear, useUpdateYear } from "./curriculum-api";
import { yearSchema, type YearValues } from "./curriculum-schemas";

type Year = components["schemas"]["AcademicYearRead"];

export function YearForm({ year, onDone }: { year?: Year; onDone: () => void }) {
  const formId = useId();
  const { locale, translate } = useMessages();
  const create = useCreateYear();
  const update = useUpdateYear(year?.id ?? "");
  const form = useForm<YearValues>({
    resolver: zodResolver(yearSchema),
    defaultValues: {
      label: year?.label ?? "",
      startsOn: year?.starts_on ?? "",
      endsOn: year?.ends_on ?? "",
    },
  });
  const errors = form.formState.errors;
  const editing = Boolean(year);

  return (
    <OffCanvas
      title={translate(editing ? "admin.editDates" : "admin.addYear")}
      onClose={onDone}
      formId={formId}
      saveLabel={translate(
        errors.root?.type === "offline"
          ? "common.noConnection"
          : editing
            ? "admin.save"
            : "admin.addYear",
      )}
      pending={form.formState.isSubmitting}
    >
      <form
        id={formId}
        noValidate
        aria-label={translate(editing ? "admin.editDates" : "admin.addYear")}
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            if (year) await update.mutateAsync(values);
            else await create.mutateAsync(values);
            onDone();
          } catch (error) {
            recordFormFailure(error, form.setError, translate, locale);
          }
        })}
      >
        <AdminTextInput
          label={translate("admin.year")}
          error={fieldText(errors.label?.message, translate)}
          {...form.register("label")}
        />
        <div className="flex flex-wrap gap-4">
          <AdminTextInput
            label={translate("admin.startsOn")}
            type="date"
            className="w-full sm:w-45"
            error={fieldText(errors.startsOn?.message, translate)}
            {...form.register("startsOn")}
          />
          <AdminTextInput
            label={translate("admin.endsOn")}
            type="date"
            className="w-full sm:w-45"
            error={fieldText(errors.endsOn?.message, translate)}
            {...form.register("endsOn")}
          />
        </div>
        {errors.root?.message ? (
          <p role="alert" className="text-caption text-admin-danger">
            {errors.root.message}
          </p>
        ) : null}
      </form>
    </OffCanvas>
  );
}
