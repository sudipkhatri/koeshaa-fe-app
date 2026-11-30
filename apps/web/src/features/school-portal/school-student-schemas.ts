import { normalisePhone } from "@keoshaa/core";
import { z } from "zod";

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

/** PATCH body: omit stream when unknown; send null only when the grade has no streams. */
export function studentPatchBody(
  values: StudentPatchValues,
  options: { clearStream: boolean },
): {
  name: string;
  grade_level_id: string | null;
  section: string | null;
  parent_phone: string | null;
  stream_id?: string | null;
} {
  const phone = values.parentPhone.trim();
  const body: {
    name: string;
    grade_level_id: string | null;
    section: string | null;
    parent_phone: string | null;
    stream_id?: string | null;
  } = {
    name: values.name.trim(),
    grade_level_id: values.gradeId || null,
    section: values.section.trim() || null,
    parent_phone: phone === "" ? null : (normalisePhone(phone) ?? null),
  };
  if (options.clearStream) {
    body.stream_id = null;
  } else if (values.streamId) {
    body.stream_id = values.streamId;
  }
  return body;
}

export function studentCreateBody(values: StudentCreateValues) {
  const phone = values.parentPhone.trim();
  return {
    name: values.name.trim(),
    grade_level_id: values.gradeId,
    date_of_birth: values.dateOfBirth,
    stream_id: values.streamId || null,
    section: values.section.trim() || null,
    parent_phone: phone === "" ? null : (normalisePhone(phone) ?? null),
  };
}
