import { z } from "zod";

export const sitePageSchema = z.object({
  slug: z.enum(["about", "terms", "privacy"]),
  locale: z.enum(["en", "ne"]),
  version: z.string().trim().min(1, { error: "admin.versionRequired" }).max(40),
  title: z.string().trim().min(1, { error: "admin.titleRequired" }).max(200),
  body: z.string().trim().min(1, { error: "admin.bodyRequired" }),
});

export type SitePageValues = z.infer<typeof sitePageSchema>;
