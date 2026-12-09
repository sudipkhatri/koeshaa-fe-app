"use client";

import { useId, useState, type TextareaHTMLAttributes } from "react";
import { useMessages } from "@/lib/locale";
import { AdminTextInput, FieldLabel } from "@/components/admin/AdminTextInput";
import { ApiNote } from "@/components/admin/ApiNote";
import { type QuestionValues } from "./content-new-schemas";
import { StatusPill } from "@/components/ui/StatusPill";

export function OptionList({
  kind,
  options,
  correct,
  error,
  onOptions,
  onCorrect,
}: {
  kind: QuestionValues["kind"];
  options: string[];
  correct: number[];
  error: string;
  onOptions: (options: string[]) => void;
  onCorrect: (correct: number[]) => void;
}) {
  const { translate } = useMessages();
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-caption font-semibold">{translate("admin.options")}</legend>
      <ul className="flex flex-col gap-2">
        {options.map((option, index) => (
          <li key={index} className="flex items-center gap-2.5">
            <input
              type={kind === "single" ? "radio" : "checkbox"}
              name="correct"
              className="size-4 accent-primary"
              checked={correct.includes(index)}
              aria-label={translate("admin.markCorrect", { number: String(index + 1) })}
              onChange={() =>
                onCorrect(
                  kind === "single"
                    ? [index]
                    : correct.includes(index)
                      ? correct.filter((item) => item !== index)
                      : [...correct, index],
                )
              }
            />
            <input
              value={option}
              aria-label={translate("admin.optionText", { number: String(index + 1) })}
              onChange={(event) =>
                onOptions(
                  options.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item,
                  ),
                )
              }
              className={`min-h-12 min-w-0 grow rounded-square border bg-admin-surface px-3 md:min-h-9 ${correct.includes(index) ? "border-primary" : "border-admin-border"}`}
            />
            {correct.includes(index) ? (
              <StatusPill tone="success">{translate("admin.correct")}</StatusPill>
            ) : null}
          </li>
        ))}
      </ul>
      {error ? <p className="mt-2 text-micro text-admin-danger">{error}</p> : null}
    </fieldset>
  );
}

export function LabelField() {
  const { translate } = useMessages();
  const [labels, setLabels] = useState("");
  return (
    <div className="mt-4">
      <AdminTextInput
        label={translate("admin.labels")}
        value={labels}
        onChange={(event) => setLabels(event.target.value)}
      />
      <div className="mt-2">
        <ApiNote what={translate("admin.labelsNote")} />
      </div>
    </div>
  );
}
export function TextArea({
  label,
  hint,
  error,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string | undefined;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <textarea
        id={id}
        rows={2}
        aria-invalid={error ? true : undefined}
        className={`min-h-20 resize-y rounded-square border bg-admin-surface px-3 py-2.5 text-admin-ink md:min-h-16 ${error ? "border-admin-danger" : "border-admin-border"}`}
        {...props}
      />
      {note ? (
        <p className={`text-micro ${error ? "text-admin-danger" : "text-admin-soft"}`}>{note}</p>
      ) : null}
    </div>
  );
}
