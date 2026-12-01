export const ROW_CHOICES = [20, 50, 100] as const;
export type RowChoice = (typeof ROW_CHOICES)[number];

export type TableMinWidth =
  | "min-w-110"
  | "min-w-140"
  | "min-w-150"
  | "min-w-160"
  | "min-w-190"
  | "min-w-205"
  | "min-w-235"
  | "min-w-260";
