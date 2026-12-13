import { normalisePhone } from "@keoshaa/core";
import { z } from "zod";

import { changedFields } from "@/lib/changed-fields";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "school.invalidDate" });

const parentPhone = z
  .string()
  .max(32)
  .refine((value) => value.trim() === "" || normalisePhone(value) !== null, {
    error: "school.invalidPhone",
  });

export const studentCreateSchema = z.object({
  name: z.string().trim().min(1, { error: "school.nameRequired" }).max(120),
  gradeId: z.string().min(1, { error: "school.gradeRequired" }),
  streamId: z.string(),
  dateOfBirth: day,
  section: z.string().max(16),
  parentPhone,
});

export type StudentCreateValues = z.infer<typeof studentCreateSchema>;

export const studentPatchSchema = z.object({
  name: z.string().trim().min(1, { error: "school.nameRequired" }).max(120),
  gradeId: z.string().min(1, { error: "school.gradeRequired" }),
  streamId: z.string(),
  section: z.string().max(16),
  parentPhone,
});

export type StudentPatchValues = z.infer<typeof studentPatchSchema>;

type StudentPatchBody = {
  name?: string;
  grade_level_id?: string;
  stream_id?: string | null;
  section?: string | null;
  parent_phone?: string | null;
};

/**
 * PATCH body with only the changed fields. Grade and stream travel together and only when the
 * class changes: the server treats them as a class move, which is refused once the student has
 * started. The stream is omitted when unknown and sent as null only when the grade has none.
 */
export function studentPatchBody(
  values: StudentPatchValues,
  saved: StudentPatchValues,
  options: { clearStream: boolean },
): StudentPatchBody {
  const body: StudentPatchBody = changedFields(studentDetails(values), studentDetails(saved));
  if (values.gradeId !== saved.gradeId || values.streamId !== saved.streamId) {
    body.grade_level_id = values.gradeId;
    if (options.clearStream) body.stream_id = null;
    else if (values.streamId) body.stream_id = values.streamId;
  }
  return body;
}

function studentDetails(values: StudentPatchValues) {
  return {
    name: values.name.trim(),
    section: values.section.trim() || null,
    parent_phone: phoneOrNull(values.parentPhone),
  };
}

function phoneOrNull(value: string): string | null {
  const phone = value.trim();
  return phone === "" ? null : (normalisePhone(phone) ?? null);
}

export function studentCreateBody(values: StudentCreateValues) {
  return {
    name: values.name.trim(),
    grade_level_id: values.gradeId,
    date_of_birth: values.dateOfBirth,
    stream_id: values.streamId || null,
    section: values.section.trim() || null,
    parent_phone: phoneOrNull(values.parentPhone),
  };
}

export const attachLookupSchema = z.object({
  name: z.string().trim().min(1, { error: "school.nameRequired" }).max(120),
  dateOfBirth: day,
  phone: z
    .string()
    .trim()
    .min(1, { error: "school.invalidPhone" })
    .refine((value) => normalisePhone(value) !== null, { error: "school.invalidPhone" }),
});

export type AttachLookupValues = z.infer<typeof attachLookupSchema>;

export const attachCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: "school.attachCodeInvalid" }),
  section: z.string().max(16),
});

export type AttachCodeValues = z.infer<typeof attachCodeSchema>;
