"use client";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useId } from "react";
import { useForm } from "react-hook-form";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { OffCanvas } from "@/components/admin/OffCanvas";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useCreateGrade, useDeleteGrade, useUpdateGrade } from "./curriculum-api";
import {
  gradeSchema,
  gradeUpdateSchema,
  type GradeUpdateValues,
  type GradeValues,
} from "./curriculum-schemas";

type Grade = components["schemas"]["GradeLevelRead"];

export function GradeForm({ grade, onDone }: { grade?: Grade; onDone: () => void }) {
  const formId = useId();
  const { locale, translate } = useMessages();
  const create = useCreateGrade();
  const update = useUpdateGrade(grade?.id ?? "");
  const remove = useDeleteGrade();
  const editing = Boolean(grade);
  const form = useForm<GradeValues | GradeUpdateValues>({
    resolver: zodResolver(editing ? gradeUpdateSchema : gradeSchema),
    defaultValues: {
      name: grade?.name ?? "",
      code: grade?.code ?? "",
      order: grade ? String(grade.sort_order) : "",
      hasStreams: grade?.has_streams ?? false,
      finalExamName: grade?.final_exam_name ?? "",
    },
  });
  const errors = form.formState.errors;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteFailure, setDeleteFailure] = useState<string | null>(null);

  async function onDelete() {
    if (!grade) return;
    setDeleteFailure(null);
    try {
      await remove.mutateAsync(grade.id);
      onDone();
    } catch (error) {
      setDeleteFailure(
        errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)),
      );
    }
  }

  return (
    <OffCanvas
      title={translate(editing ? "admin.editGrade" : "admin.addGrade")}
      onClose={onDone}
      formId={formId}
      saveLabel={translate(
        errors.root?.type === "offline"
          ? "common.noConnection"
          : editing
            ? "admin.save"
            : "admin.addGrade",
      )}
      pending={form.formState.isSubmitting}
    >
      <form
        id={formId}
        noValidate
        aria-label={translate(editing ? "admin.editGrade" : "admin.addGrade")}
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            if (grade) await update.mutateAsync(values as GradeUpdateValues);
            else await create.mutateAsync(values as GradeValues);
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
          {editing ? (
            <p className="w-full text-caption sm:w-45">
              <span className="text-admin-soft">{translate("admin.code")}</span> {grade?.code}
            </p>
          ) : (
            <AdminTextInput
              label={translate("admin.code")}
              className="w-full sm:w-45"
              error={fieldText("code" in errors ? errors.code?.message : undefined, translate)}
              {...form.register("code")}
            />
          )}
          <AdminTextInput
            label={translate("admin.order")}
            inputMode="numeric"
            className="w-full sm:w-32"
            error={fieldText(errors.order?.message, translate)}
            {...form.register("order")}
          />
        </div>
        <AdminTextInput
          label={translate("admin.finalExam")}
          error={fieldText(errors.finalExamName?.message, translate)}
          {...form.register("finalExamName")}
        />
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            {...form.register("hasStreams")}
          />
          <span className="text-caption font-semibold">{translate("admin.hasStreams")}</span>
        </label>
        {errors.root?.message ? (
          <p role="alert" className="text-caption text-admin-danger">
            {errors.root.message}
          </p>
        ) : null}
        {editing ? (
          <div className="flex flex-col gap-2 border-t border-admin-rule pt-4">
            <p className="text-caption text-admin-soft">{translate("admin.deleteGradeNote")}</p>
            {confirmDelete ? (
              <div className="flex flex-wrap gap-2.5">
                <AdminButton
                  type="button"
                  tone="danger"
                  pending={remove.isPending}
                  onClick={() => void onDelete()}
                >
                  {translate("admin.deleteGradeConfirm")}
                </AdminButton>
                <AdminButton type="button" tone="quiet" onClick={() => setConfirmDelete(false)}>
                  {translate("admin.cancel")}
                </AdminButton>
              </div>
            ) : (
              <AdminButton type="button" tone="dangerQuiet" onClick={() => setConfirmDelete(true)}>
                {translate("admin.deleteGrade")}
              </AdminButton>
            )}
            {deleteFailure ? (
              <p role="alert" className="text-caption text-admin-danger">
                {deleteFailure}
              </p>
            ) : null}
          </div>
        ) : null}
      </form>
    </OffCanvas>
  );
}
