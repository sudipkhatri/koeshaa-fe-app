"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTable } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { useRemoveMethod, type Identifier, type User } from "./api";
import { MethodForm } from "./MethodForm";
import { methodColumns, methodLabel } from "./method-columns";
import { passwordConfirmSchema, type PasswordConfirmValues } from "./schemas";

type Editing =
  | { mode: "add" }
  | { mode: "replace"; method: Identifier }
  | { mode: "remove"; method: Identifier }
  | null;

export function SignInMethods({ user }: { user: User }) {
  const { locale, translate } = useMessages();
  const [editing, setEditing] = useState<Editing>(null);
  const last = user.identifiers.length <= 1;

  const columns = useMemo(
    () =>
      methodColumns({
        locale,
        translate,
        last,
        onReplace: (method) => setEditing({ mode: "replace", method }),
        onRemove: (method) => setEditing({ mode: "remove", method }),
      }),
    [last, locale, translate],
  );
  const table = useTable({
    features: dataTableFeatures,
    data: user.identifiers,
    columns,
    getRowId: (row) => row.id,
  });
  const close = () => setEditing(null);

  return (
    <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-4">
        <div className="flex min-w-0 grow flex-col gap-0.5">
          <h2 className="text-body font-semibold">{translate("account.methodsTitle")}</h2>
          <p className="text-caption text-admin-soft">{translate("account.methodsBody")}</p>
        </div>
        <AdminButton
          tone="quiet"
          aria-expanded={editing?.mode === "add"}
          onClick={() => setEditing(editing?.mode === "add" ? null : { mode: "add" })}
        >
          {translate("account.addMethod")}
        </AdminButton>
      </div>
      <DataTable table={table} bare minWidth="min-w-150" roomy />
      {editing?.mode === "add" ? <MethodForm replacing={null} onDone={close} /> : null}
      {editing?.mode === "replace" ? (
        <MethodForm key={editing.method.id} replacing={editing.method} onDone={close} />
      ) : null}
      {editing?.mode === "remove" ? (
        <RemoveMethod key={editing.method.id} method={editing.method} onDone={close} />
      ) : null}
    </section>
  );
}

function RemoveMethod({ method, onDone }: { method: Identifier; onDone: () => void }) {
  const { locale, translate } = useMessages();
  const remove = useRemoveMethod();
  const form = useForm<PasswordConfirmValues>({
    resolver: zodResolver(passwordConfirmSchema),
    defaultValues: { currentPassword: "" },
  });
  const errors = form.formState.errors;
  const title = translate("account.removeTitle", { value: methodLabel(method) });

  return (
    <form
      noValidate
      aria-label={title}
      className="flex flex-col gap-3.5 border-t border-admin-rule bg-admin-danger-soft px-6 py-4.5"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await remove.mutateAsync({ id: method.id, currentPassword: values.currentPassword });
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-caption text-admin-soft">{translate("account.removeBody")}</p>
      </div>
      <AdminTextInput
        label={translate("account.currentPassword")}
        type="password"
        autoComplete="current-password"
        className="sm:max-w-80"
        error={fieldText(errors.currentPassword?.message, translate)}
        {...form.register("currentPassword")}
      />
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <AdminButton type="submit" tone="danger" pending={form.formState.isSubmitting}>
          {translate(
            errors.root?.type === "offline" ? "common.noConnection" : "account.removeConfirm",
          )}
        </AdminButton>
        <AdminButton tone="quiet" onClick={onDone}>
          {translate("account.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
