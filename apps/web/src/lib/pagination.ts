import { ApiError } from "@keoshaa/core";
import type { components } from "@keoshaa/api-client";

type Schemas = components["schemas"];
type Pagination = Schemas["CursorPagination"] | Schemas["OffsetPagination"];

export const PAGE_LIMIT = 20;
export const LIST_STALE_MS = 15_000;

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export function requireData<T>(body: { data: T } | undefined): T {
  if (!body) throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
  return body.data;
}

function nextCursor(pagination: Pagination | null | undefined): string | null {
  if (!pagination || !("next_cursor" in pagination)) return null;
  return pagination.next_cursor ?? null;
}

export function cursorPage<T>(
  body: { data: T[]; meta?: { pagination?: Pagination | null } } | undefined,
): CursorPage<T> {
  const envelope = requireData(body ? { data: body } : undefined);
  return { items: envelope.data, nextCursor: nextCursor(envelope.meta?.pagination) };
}

/** Every row of an offset-paged list: asks until `total` is reached or a page comes back short. */
export async function collectAll<T>(
  fetchPage: (limit: number, offset: number) => Promise<{ items: T[]; total: number }>,
  limit = 100,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const page = await fetchPage(limit, rows.length);
    rows.push(...page.items);
    if (rows.length >= page.total || page.items.length < limit) return rows;
  }
}

export function flattenPages<T>(data: { pages: CursorPage<T>[] } | undefined): T[] {
  return data?.pages.flatMap((page) => page.items) ?? [];
}
