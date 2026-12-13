import type { InfiniteData } from "@tanstack/react-query";

import {
  reviseItemWhere,
  reviseTypeCounts,
  toReviseSections,
  withoutReviseItem,
  withReviseItemRestored,
  type ReviseItem,
  type RevisePage,
} from "./revise-items";

const item = (id: string, overrides: Partial<ReviseItem> = {}): ReviseItem => ({
  item_type: "idea",
  item_id: id,
  type: "theory",
  title: id,
  subject_id: "s1",
  chapter_id: "c1",
  mistake_stage: null,
  due_on: null,
  saved_at: null,
  ...overrides,
});

const page = (overrides: Partial<RevisePage> = {}): RevisePage => ({
  missed: [],
  due: [],
  saved: [],
  missed_truncated: false,
  due_truncated: false,
  saved_next_cursor: null,
  counts_by_type: {},
  ...overrides,
});

const infinite = (...pages: RevisePage[]): InfiniteData<RevisePage, string | null> => ({
  pages,
  pageParams: pages.map((_, index) => (index === 0 ? null : `c${index}`)),
});

describe("toReviseSections", () => {
  it("takes Missed and Due from page one, joins Saved across pages and drops empty sections", () => {
    const sections = toReviseSections([
      page({ missed: [item("m1")], missed_truncated: true, saved: [item("s1")] }),
      page({ missed: [item("ignored")], saved: [item("s2")] }),
    ]);
    expect(sections.map((section) => section.key)).toEqual(["missed", "saved"]);
    expect(sections[0]).toMatchObject({ truncated: true, data: [{ item_id: "m1" }] });
    expect(sections[1]?.data.map((entry) => entry.item_id)).toEqual(["s1", "s2"]);
  });

  it("is empty before the first page arrives", () => {
    expect(toReviseSections([])).toEqual([]);
  });
});

describe("reviseTypeCounts", () => {
  it("lists types with items in a fixed order", () => {
    const counts = reviseTypeCounts(
      page({ counts_by_type: { objective: 1, theory: 3, numerical: 0 } }),
    );
    expect(counts).toEqual([
      { type: "theory", n: 3 },
      { type: "objective", n: 1 },
    ]);
  });
});

describe("withoutReviseItem", () => {
  it("removes the item from every list and lowers its type count once", () => {
    const target = item("x", { type: "numerical" });
    const data = infinite(
      page({ missed: [target, item("a")], due: [target], counts_by_type: { numerical: 2 } }),
      page({ saved: [target], counts_by_type: { numerical: 2 } }),
    );
    const next = withoutReviseItem(data, target);
    expect(next.pages[0]?.missed.map((entry) => entry.item_id)).toEqual(["a"]);
    expect(next.pages[0]?.due).toEqual([]);
    expect(next.pages[1]?.saved).toEqual([]);
    expect(next.pages[0]?.counts_by_type.numerical).toBe(1);
  });

  it("lowers the count when the item is only on a later page", () => {
    const target = item("x");
    const data = infinite(page({ counts_by_type: { theory: 1 } }), page({ saved: [target] }));
    expect(withoutReviseItem(data, target).pages[0]?.counts_by_type.theory).toBe(0);
  });

  it("leaves Revise alone when the item is not listed", () => {
    const data = infinite(page({ missed: [item("a")], counts_by_type: { theory: 1 } }));
    expect(withoutReviseItem(data, item("x"))).toBe(data);
  });

  it("matches on item type as well as id", () => {
    const data = infinite(page({ saved: [item("x", { item_type: "topic_step" })] }));
    expect(withoutReviseItem(data, item("x")).pages[0]?.saved).toHaveLength(1);
  });
});

describe("withReviseItemRestored", () => {
  it("puts the item back only in the lists it came from and bumps the count once", () => {
    const target = item("x", { type: "numerical" });
    const where = { missed: true, due: false, saved: true };
    const data = infinite(page({ missed: [item("a")], counts_by_type: { numerical: 0 } }));
    const next = withReviseItemRestored(data, target, where);
    expect(next.pages[0]?.missed.map((entry) => entry.item_id)).toEqual(["x", "a"]);
    expect(next.pages[0]?.due).toEqual([]);
    expect(next.pages[0]?.saved.map((entry) => entry.item_id)).toEqual(["x"]);
    expect(next.pages[0]?.counts_by_type.numerical).toBe(1);
  });

  it("leaves Revise alone when the item is already listed", () => {
    const target = item("x");
    const data = infinite(page({ missed: [target], counts_by_type: { theory: 1 } }));
    expect(withReviseItemRestored(data, target, { missed: true, due: false, saved: false })).toBe(
      data,
    );
  });

  it("records which lists held the item before removal", () => {
    const target = item("x");
    const data = infinite(page({ missed: [target], due: [target] }), page({ saved: [target] }));
    expect(reviseItemWhere(data, target)).toEqual({ missed: true, due: true, saved: true });
  });
});
