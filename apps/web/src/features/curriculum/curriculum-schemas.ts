import { z } from "zod";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "admin.invalidDate" });

const code = z
  .string()
  .trim()
  .min(1, { error: "admin.codeRequired" })
  .regex(/^[a-z0-9_]+$/, { error: "admin.codePattern" });

const order = z
  .string()
  .trim()
  .regex(/^\d+$/, { error: "admin.orderRequired" })
  .refine(
    (value) => {
      const next = Number(value);
      return next >= 0 && next <= 1000;
    },
    { error: "admin.orderRequired" },
  );

export const yearSchema = z
  .object({
    label: z.string().trim().min(1, { error: "admin.nameRequired" }).max(40),
    startsOn: day,
    endsOn: day,
  })
  .refine((value) => value.endsOn >= value.startsOn, {
    path: ["endsOn"],
    error: "admin.endsBeforeStart",
  });

export type YearValues = z.infer<typeof yearSchema>;

export const gradeSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(40),
  code: code.max(16),
  order,
  hasStreams: z.boolean(),
  finalExamName: z.string().trim().min(1, { error: "admin.finalExamRequired" }).max(40),
});

export type GradeValues = z.infer<typeof gradeSchema>;

export const gradeUpdateSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(40),
  order,
  hasStreams: z.boolean(),
  finalExamName: z.string().trim().max(40),
});

export type GradeUpdateValues = z.infer<typeof gradeUpdateSchema>;

export const streamSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(60),
  code: code.max(32),
});

export type StreamValues = z.infer<typeof streamSchema>;

export const streamUpdateSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(60),
});

export type StreamUpdateValues = z.infer<typeof streamUpdateSchema>;
