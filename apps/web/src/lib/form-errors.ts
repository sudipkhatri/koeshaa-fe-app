"use client";

import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { ApiError, NetworkError } from "@keoshaa/core";
import type { Locale, MessageKey } from "@keoshaa/i18n";

import { errorMessage, formatRetryTime } from "./errors";

/**
 * Maps OpenAPI / snake_case VALIDATION_ERROR fields onto camelCase form paths
 * used by RHF schemas in this app.
 */
const API_FIELD_TO_FORM: Record<string, string> = {
  sort_order: "order",
  final_exam_name: "finalExamName",
  has_streams: "hasStreams",
  curriculum_order: "order",
  grade_level_id: "gradeId",
  stream_id: "streamId",
  date_of_birth: "dateOfBirth",
  parent_phone: "parentPhone",
  contact_phone: "contact_phone",
  academic_year_id: "academic_year_id",
  price_per_seat_paisa: "price_rupees",
};

/** Puts VALIDATION_ERROR onto the matching fields. The server's message text is not shown. */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  translate: (key: MessageKey) => string,
): void {
  if (!(error instanceof ApiError) || error.code !== "VALIDATION_ERROR") return;
  for (const detail of error.details) {
    if (!detail.field) continue;
    const path = (API_FIELD_TO_FORM[detail.field] ?? detail.field) as FieldPath<T>;
    setError(path, { message: translate("errors.VALIDATION_ERROR") });
  }
}

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

/** Maps a failed submit onto field errors and one root message, keeping the typed values. */
export function recordFormFailure<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  translate: Translate,
  locale: Locale,
): void {
  applyFieldErrors(error, setError, translate);
  setError("root", {
    type: error instanceof NetworkError ? "offline" : "server",
    message: errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)),
  });
}

/** Shows a catalogue key stored as a zod error, or the text itself when it is already translated. */
export function fieldText(
  message: string | undefined,
  translate: (key: MessageKey) => string,
): string | undefined {
  if (!message) return undefined;
  const translated = translate(message as MessageKey);
  return translated === message ? message : translated;
}
