"use client";

import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { ApiError, NetworkError } from "@keoshaa/core";
import { isErrorCode, type Locale, type MessageKey } from "@keoshaa/i18n";

import { errorMessage, formatRetryTime } from "./errors";

/**
 * Maps snake_case API field names onto the camelCase form paths used by RHF schemas in this
 * app. A form whose field names differ further passes its own `fields` on top.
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
  price_per_seat_paisa: "price_rupees",
  current_password: "currentPassword",
  new_password: "newPassword",
};

type FieldNames = Readonly<Record<string, string>>;

/**
 * Puts every error that names a field onto that field, whatever the code. The message comes
 * from the catalogue (the detail's code, then the error's), never from the server's text.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  translate: (key: MessageKey) => string,
  fields: FieldNames = {},
): void {
  if (!(error instanceof ApiError)) return;
  for (const detail of error.details) {
    const apiField = detail.field;
    if (!apiField) continue;
    const path = (fields[apiField] ?? API_FIELD_TO_FORM[apiField] ?? apiField) as FieldPath<T>;
    setError(path, { message: translate(fieldMessageKey(detail.code, error.code)) });
  }
}

function fieldMessageKey(detailCode: string, errorCode: string): MessageKey {
  for (const code of [detailCode, errorCode]) {
    if (code !== "VALIDATION_ERROR" && isErrorCode(code)) return `errors.${code}` as MessageKey;
  }
  return "errors.VALIDATION_ERROR";
}

type Translate = (key: MessageKey, params?: Readonly<Record<string, string | number>>) => string;

/** Maps a failed submit onto field errors and one root message, keeping the typed values. */
export function recordFormFailure<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  translate: Translate,
  locale: Locale,
  fields?: FieldNames,
): void {
  applyFieldErrors(error, setError, translate, fields);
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
