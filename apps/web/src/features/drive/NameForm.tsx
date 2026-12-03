"use client";

import { useState, type FormEvent } from "react";

import { FormAlert } from "@/components/admin/FormAlert";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

const MAX_NAME = 255;

/** One-field form for a new folder or a new name; keeps what was typed when saving fails. */
export function NameForm({
  label,
  initial = "",
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  label: string;
  initial?: string;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const { locale, translate } = useMessages();
  const [name, setName] = useState(initial);
  const [missing, setMissing] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === "") {
      setMissing(true);
      return;
    }
    onSubmit(name);
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 border-b border-admin-rule px-6 py-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <AdminTextInput
          label={label}
          value={name}
          maxLength={MAX_NAME}
          autoFocus
          className="grow"
          error={missing ? translate("drive.nameRequired") : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setMissing(false);
          }}
        />
        <div className="flex gap-2">
          <AdminButton type="submit" pending={pending}>
            {submitLabel}
          </AdminButton>
          <AdminButton type="button" tone="quiet" onClick={onCancel}>
            {translate("drive.cancel")}
          </AdminButton>
        </div>
      </div>
      {error ? (
        <FormAlert
          message={errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale))}
        />
      ) : null}
    </form>
  );
}
