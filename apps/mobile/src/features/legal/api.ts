import { useQuery } from "@tanstack/react-query";

import { isApiError } from "@keoshaa/core";
import type { ApiClient } from "@keoshaa/api-client";

import { useLocale } from "@/lib/locale";
import { keys } from "@/lib/query";
import { useApi } from "@/features/session/use-api";

export type LegalSlug = "terms" | "privacy";

export interface LegalPage {
  title: string;
  body: string;
  version: string;
}

async function loadPage(
  api: ApiClient,
  slug: LegalSlug,
  locale: string,
): Promise<LegalPage | null> {
  try {
    const { data } = await api.GET("/api/v1/site-pages/{slug}", {
      params: { path: { slug }, query: { locale: locale === "ne" ? "ne" : "en" } },
    });
    const page = data?.data;
    return page ? { title: page.title, body: page.body, version: page.version } : null;
  } catch (error) {
    if (isApiError(error, "PAGE_NOT_FOUND")) return null;
    throw error;
  }
}

/** The published page, or `null` when staff have not published it yet (then the app shows its summary). */
export function useLegalPage(slug: LegalSlug, enabled = true) {
  const api = useApi();
  const { locale } = useLocale();
  return useQuery({
    queryKey: keys.page(slug, locale),
    enabled,
    // Published pages never change (a new version is a new row): keep them a day.
    staleTime: 24 * 60 * 60_000,
    queryFn: () => (api ? loadPage(api, slug, locale) : Promise.resolve(null)),
  });
}

/** The versions people must agree to, as the server enforces them on sign-up. */
export async function currentConsentVersions(api: ApiClient) {
  const { data } = await api.GET("/api/v1/public/consent-versions");
  const versions = data?.data;
  if (!versions) throw new Error("Empty consent versions response");
  return { termsVersion: versions.terms_version, privacyVersion: versions.privacy_version };
}
