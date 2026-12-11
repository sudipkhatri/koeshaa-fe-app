/** Where to go after sign-in: only a path inside this app's console or portal, never another site. */
export function safeNext(raw: string | null | undefined, fallback = "/admin"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  return /^\/(admin|school)(\/|$|\?)/.test(raw) ? raw : fallback;
}

/** The sign-in page address that comes back to `path` afterwards. */
export function loginHref(path: string): string {
  return `/login?next=${encodeURIComponent(path)}`;
}
