"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

import type { SitePageValues } from "./site-page-schemas";

type Schemas = components["schemas"];
type SitePage = Schemas["SitePageRead"];

export function usePublishSitePage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: SitePageValues) => {
      const { data } = await api.POST("/api/v1/admin/site-pages", {
        body: {
          slug: values.slug,
          locale: values.locale,
          version: values.version.trim(),
          title: values.title.trim(),
          body: values.body.trim(),
        },
      });
      return requireData<SitePage>(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "site-pages"] });
    },
  });
}
