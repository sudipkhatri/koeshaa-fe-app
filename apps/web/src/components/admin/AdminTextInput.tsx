"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export function AdminTextInput({
  label,
  hint,
  error,
  strong = false,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  strong?: boolean;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={`min-h-12 rounded-square border bg-admin-subtle px-3.5 text-small text-admin-ink placeholder:text-admin-faint focus:bg-admin-surface focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${strong ? "text-body font-semibold tabular-nums md:min-h-11" : "md:min-h-11"} ${error ? "border-admin-danger" : "border-admin-border"}`}
        {...props}
      />
      {note ? (
        <p id={noteId} className={`text-micro ${error ? "text-admin-danger" : "text-admin-soft"}`}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-caption font-semibold text-admin-ink">
      {children}
    </label>
  );
}
