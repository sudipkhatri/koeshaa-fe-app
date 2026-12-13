import type { components } from "@keoshaa/api-client";
import { normaliseIdentifier, normalisePhone } from "@keoshaa/core";

type IdentifierKind = components["schemas"]["IdentifierKind"];

export type AccountSearch =
  | { name: string; identifierKind: null; identifier: null }
  | { name: null; identifierKind: IdentifierKind; identifier: string }
  | { name: null; identifierKind: null; identifier: null };

/** One free-text box: a phone number or email searches exactly, anything else by name. */
export function parseAccountSearch(text: string): AccountSearch {
  const trimmed = text.trim();
  if (!trimmed) return { name: null, identifierKind: null, identifier: null };
  if (/^[+\d][\d\s-]{5,}$/.test(trimmed)) {
    const phone = normalisePhone(trimmed);
    if (phone) return { name: null, identifierKind: "phone", identifier: phone };
  }
  if (trimmed.includes("@")) {
    const parsed = normaliseIdentifier(trimmed);
    if (parsed?.kind === "email")
      return { name: null, identifierKind: "email", identifier: parsed.value };
  }
  return { name: trimmed, identifierKind: null, identifier: null };
}
