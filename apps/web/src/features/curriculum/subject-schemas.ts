import { z } from "zod";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "admin.invalidDate" });

const code = z
  .string()
  .trim()
  .min(1, { error: "admin.codeRequired" })
  .max(40)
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

export const subjectSchema = z
  .object({
    name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(80),
    code,
    order,
    gradeId: z.string().min(1, { error: "admin.gradeRequired" }),
    streamId: z.string(),
    needsStream: z.boolean(),
  })
  .refine((value) => !value.needsStream || value.streamId.length > 0, {
    path: ["streamId"],
    error: "admin.streamRequired",
  });

export type SubjectValues = z.infer<typeof subjectSchema>;

/** Name and order only — the board keeps code fixed after create even though SubjectUpdate allows it. */
export const subjectEditSchema = z.object({
  name: z.string().trim().min(1, { error: "admin.nameRequired" }).max(80),
  order,
});

export type SubjectEditValues = z.infer<typeof subjectEditSchema>;

export const availabilitySchema = z
  .object({
    status: z.enum(["available", "partial", "coming_soon"]),
    expectedOn: z.string(),
  })
  .refine((value) => value.expectedOn === "" || day.safeParse(value.expectedOn).success, {
    path: ["expectedOn"],
    error: "admin.invalidDate",
  });

export type AvailabilityValues = z.infer<typeof availabilitySchema>;
