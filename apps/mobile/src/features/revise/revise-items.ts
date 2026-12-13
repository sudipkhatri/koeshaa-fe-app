import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import type { InfiniteData } from "@tanstack/react-query";

export type RevisePage = components["schemas"]["ReviseRead"];
export type ReviseItem = components["schemas"]["ReviseItemRead"];
export type ReviseType = components["schemas"]["ReviseType"];
export type ReviseSectionKey = "missed" | "due" | "saved";

export const REVISE_TYPES: readonly ReviseType[] = [
  "theory",
  "numerical",
  "objective",
  "topic_step",
  "problem_type",
];

export const reviseTypeLabel: Record<ReviseType, MessageKey> = {
  theory: "revise.typeTheory",
  numerical: "revise.typeNumerical",
  objective: "revise.typeObjective",
  topic_step: "revise.typeTopicStep",
  problem_type: "revise.typeProblemType",
};

export interface ReviseSection {
  key: ReviseSectionKey;
  data: ReviseItem[];
  /** The server sent only the first part of this list. */
  truncated: boolean;
}

export const reviseItemKey = (item: Pick<ReviseItem, "item_type" | "item_id">) =>
  `${item.item_type}:${item.item_id}`;

/** Missed and Due come with the first page; Saved is joined across every page loaded. */
export function toReviseSections(pages: readonly RevisePage[]): ReviseSection[] {
  const first = pages[0];
  if (!first) return [];
  const sections: ReviseSection[] = [
    { key: "missed", data: first.missed, truncated: first.missed_truncated },
    { key: "due", data: first.due, truncated: first.due_truncated },
    { key: "saved", data: pages.flatMap((page) => page.saved), truncated: false },
  ];
  return sections.filter((section) => section.data.length > 0);
}

/** Types that have something to revise, in a fixed order, with their counts. */
export function reviseTypeCounts(page: RevisePage | undefined): { type: ReviseType; n: number }[] {
  const counts = page?.counts_by_type ?? {};
  return REVISE_TYPES.map((type) => ({ type, n: counts[type] ?? 0 })).filter(({ n }) => n > 0);
}

export interface ReviseItemWhere {
  missed: boolean;
  due: boolean;
  saved: boolean;
}

/** Which Revise lists currently hold this item (Saved may be on a later page). */
export function reviseItemWhere(
  data: InfiniteData<RevisePage, string | null>,
  item: Pick<ReviseItem, "item_type" | "item_id">,
): ReviseItemWhere {
  const key = reviseItemKey(item);
  const has = (list: readonly ReviseItem[]) =>
    list.some((candidate) => reviseItemKey(candidate) === key);
  return {
    missed: data.pages.some((page) => has(page.missed)),
    due: data.pages.some((page) => has(page.due)),
    saved: data.pages.some((page) => has(page.saved)),
  };
}

/** Revise as it will look once the server has removed the item. Counts are read from page one. */
export function withoutReviseItem(
  data: InfiniteData<RevisePage, string | null>,
  item: ReviseItem,
): InfiniteData<RevisePage, string | null> {
  const key = reviseItemKey(item);
  const keep = (candidate: ReviseItem) => reviseItemKey(candidate) !== key;
  const listed = data.pages.some((page) =>
    [...page.missed, ...page.due, ...page.saved].some((candidate) => !keep(candidate)),
  );
  if (!listed) return data;
  const pages = data.pages.map((page, index) => {
    const lists = {
      missed: page.missed.filter(keep),
      due: page.due.filter(keep),
      saved: page.saved.filter(keep),
    };
    if (index > 0) return { ...page, ...lists };
    const count = page.counts_by_type[item.type] ?? 0;
    const counts_by_type = { ...page.counts_by_type, [item.type]: Math.max(0, count - 1) };
    return { ...page, ...lists, counts_by_type };
  });
  return { ...data, pages };
}

/**
 * Puts one removed item back into the lists it came from. Other optimistic removals stay removed.
 * Saved items are restored on page one so the row is visible again until Revise refetches.
 */
export function withReviseItemRestored(
  data: InfiniteData<RevisePage, string | null>,
  item: ReviseItem,
  where: ReviseItemWhere,
): InfiniteData<RevisePage, string | null> {
  if (!where.missed && !where.due && !where.saved) return data;
  const key = reviseItemKey(item);
  const already = data.pages.some((page) =>
    [...page.missed, ...page.due, ...page.saved].some(
      (candidate) => reviseItemKey(candidate) === key,
    ),
  );
  if (already) return data;
  const pages = data.pages.map((page, index) => {
    if (index > 0) return page;
    const missed = where.missed ? [item, ...page.missed] : page.missed;
    const due = where.due ? [item, ...page.due] : page.due;
    const saved = where.saved ? [item, ...page.saved] : page.saved;
    const count = page.counts_by_type[item.type] ?? 0;
    return {
      ...page,
      missed,
      due,
      saved,
      counts_by_type: { ...page.counts_by_type, [item.type]: count + 1 },
    };
  });
  return { ...data, pages };
}
