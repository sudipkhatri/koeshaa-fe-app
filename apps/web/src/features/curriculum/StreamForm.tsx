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
import { useCreateStream, useDeleteStream, useUpdateStream } from "./curriculum-api";
import {
  streamSchema,
  streamUpdateSchema,
  type StreamUpdateValues,
  type StreamValues,
} from "./curriculum-schemas";

type Stream = components["schemas"]["StreamRead"];

export function StreamForm({ stream, onDone }: { stream?: Stream; onDone: () => void }) {
  const formId = useId();
  const { locale, translate } = useMessages();
  const create = useCreateStream();
  const update = useUpdateStream(stream?.id ?? "");
  const remove = useDeleteStream();
  const editing = Boolean(stream);
  const form = useForm<StreamValues | StreamUpdateValues>({
    resolver: zodResolver(editing ? streamUpdateSchema : streamSchema),
    defaultValues: {
      name: stream?.name ?? "",
      code: stream?.code ?? "",
    },
  });
  const errors = form.formState.errors;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteFailure, setDeleteFailure] = useState<string | null>(null);

  async function onDelete() {
    if (!stream) return;
    setDeleteFailure(null);
    try {
      await remove.mutateAsync(stream.id);
      onDone();
    } catch (error) {
      setDeleteFailure(
        errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)),
      );
    }
  }

  return (
    <OffCanvas
      title={translate(editing ? "admin.editStream" : "admin.addStream")}
      onClose={onDone}
      formId={formId}
      saveLabel={translate(
        errors.root?.type === "offline"
          ? "common.noConnection"
          : editing
            ? "admin.save"
            : "admin.addStream",
      )}
      pending={form.formState.isSubmitting}
    >
      <form
        id={formId}
        noValidate
        aria-label={translate(editing ? "admin.editStream" : "admin.addStream")}
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            if (stream) await update.mutateAsync(values as StreamUpdateValues);
            else await create.mutateAsync(values as StreamValues);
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
        {editing ? (
          <p className="text-caption">
            <span className="text-admin-soft">{translate("admin.code")}</span> {stream?.code}
          </p>
        ) : (
          <AdminTextInput
            label={translate("admin.code")}
            className="w-full sm:w-45"
            error={fieldText("code" in errors ? errors.code?.message : undefined, translate)}
            {...form.register("code")}
          />
        )}
        {errors.root?.message ? (
          <p role="alert" className="text-caption text-admin-danger">
            {errors.root.message}
          </p>
        ) : null}
        {editing ? (
          <div className="flex flex-col gap-2 border-t border-admin-rule pt-4">
            <p className="text-caption text-admin-soft">{translate("admin.deleteStreamNote")}</p>
            {confirmDelete ? (
              <div className="flex flex-wrap gap-2.5">
                <AdminButton
                  type="button"
                  tone="danger"
                  pending={remove.isPending}
                  onClick={() => void onDelete()}
                >
                  {translate("admin.deleteStreamConfirm")}
                </AdminButton>
                <AdminButton type="button" tone="quiet" onClick={() => setConfirmDelete(false)}>
                  {translate("admin.cancel")}
                </AdminButton>
              </div>
            ) : (
              <AdminButton type="button" tone="dangerQuiet" onClick={() => setConfirmDelete(true)}>
                {translate("admin.deleteStream")}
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
