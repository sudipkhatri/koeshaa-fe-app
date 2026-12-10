import type { Subject } from "@/features/learn/types";

import {
  findReadingChapter,
  orderHomeSubjects,
  sumTierProgress,
  toHomeSubjectViews,
  withSubjectRestored,
  withSubjectStarred,
  type HomeRead,
} from "./home-subjects";

type HomeSubject = HomeRead["subjects"][number];

function homeSubject(id: string, overrides: Partial<HomeSubject> = {}): HomeSubject {
  return {
    id,
    name: id,
    kind: "compulsory",
    availability: "available",
    starred: false,
    star_position: null,
    ideas_total: 0,
    learnt_by_tier: {},
    due_today: 0,
    chapter_count: 0,
    ...overrides,
  };
}

const maths: Subject = {
  id: "mathematics",
  subjectId: "s1",
  art: "maths",
  name: { en: "Mathematics", ne: "गणित" },
  chapters: [],
  doneCount: 0,
  currentPercent: 0,
};

describe("sumTierProgress", () => {
  it("adds learnt and total across tiers", () => {
    expect(
      sumTierProgress({ core: { learnt: 3, total: 10 }, stretch: { learnt: 1, total: 5 } }),
    ).toEqual({ learnt: 4, total: 15 });
  });

  it("is zero when the subject has no tiers yet", () => {
    expect(sumTierProgress({})).toEqual({ learnt: 0, total: 0 });
  });
});

describe("orderHomeSubjects", () => {
  it("puts starred subjects first by position and keeps the rest in server order", () => {
    const ordered = orderHomeSubjects([
      homeSubject("a"),
      homeSubject("b", { starred: true, star_position: 1 }),
      homeSubject("c"),
      homeSubject("d", { starred: true, star_position: 0 }),
    ]);
    expect(ordered.map((subject) => subject.id)).toEqual(["d", "b", "a", "c"]);
  });

  it("returns an empty list unchanged", () => {
    expect(orderHomeSubjects([])).toEqual([]);
  });
});

describe("withSubjectStarred", () => {
  const home: HomeRead = {
    subjects: [homeSubject("a", { starred: true, star_position: 0 }), homeSubject("b")],
  };

  it("stars a subject after the ones already starred", () => {
    const next = withSubjectStarred(home, "b", true);
    expect(next.subjects[1]).toMatchObject({ starred: true, star_position: 1 });
  });

  it("clears the position when a subject is unstarred", () => {
    const next = withSubjectStarred(home, "a", false);
    expect(next.subjects[0]).toMatchObject({ starred: false, star_position: null });
  });

  it("keeps the position of a subject that is already starred", () => {
    expect(withSubjectStarred(home, "a", true)).toEqual(home);
  });

  it("starts at position zero when nothing is starred", () => {
    const next = withSubjectStarred({ subjects: [homeSubject("b")] }, "b", true);
    expect(next.subjects[0]?.star_position).toBe(0);
  });
});

describe("star edge cases", () => {
  it("keeps server order between subjects with the same star position", () => {
    const ordered = orderHomeSubjects([
      homeSubject("a", { starred: true, star_position: 1 }),
      homeSubject("b", { starred: true, star_position: 1 }),
    ]);
    expect(ordered.map((subject) => subject.id)).toEqual(["a", "b"]);
  });

  it("treats a starred subject with no position as the first position", () => {
    const next = withSubjectStarred(
      { subjects: [homeSubject("a", { starred: true, star_position: null }), homeSubject("b")] },
      "b",
      true,
    );
    expect(next.subjects[1]?.star_position).toBe(0);
  });
});

describe("withSubjectRestored", () => {
  it("puts back one subject and leaves the others as they are now", () => {
    const now: HomeRead = {
      subjects: [
        homeSubject("a", { starred: true, star_position: 0 }),
        homeSubject("b", { starred: false }),
      ],
    };
    const restored = withSubjectRestored(now, homeSubject("a"));
    expect(restored.subjects[0]).toMatchObject({ starred: false, star_position: null });
    expect(restored.subjects[1]).toBe(now.subjects[1]);
  });
});

describe("findReadingChapter", () => {
  const chapter = (id: string) => ({
    id,
    number: 1,
    name: id,
    status: "in_progress",
    ideas_total: 0,
    learnt: 0,
    due_today: 0,
    video_count: 0,
    locked: false,
    reviewed: false,
  });

  it("returns the chapter and its zero-based position", () => {
    const found = findReadingChapter([chapter("c1"), chapter("c2")], "c2");
    expect(found).toMatchObject({ index: 1, chapter: { id: "c2" } });
  });

  it("returns null when the chapter is no longer listed", () => {
    expect(findReadingChapter([chapter("c1")], "gone")).toBeNull();
    expect(findReadingChapter([], "c1")).toBeNull();
  });
});

describe("toHomeSubjectViews", () => {
  it("takes the route, art and Nepali name from the matching class subject", () => {
    const [view] = toHomeSubjectViews(
      [homeSubject("s1", { learnt_by_tier: { core: { learnt: 2, total: 8 } } })],
      [maths],
    );
    expect(view).toEqual({
      subjectId: "s1",
      routeId: "mathematics",
      art: "maths",
      name: { en: "Mathematics", ne: "गणित" },
      starred: false,
      ideasLearnt: 2,
      ideasTotal: 8,
      percentLearnt: 25,
    });
  });

  it("falls back to the server name and no route when the subject is not in the class", () => {
    const [view] = toHomeSubjectViews([homeSubject("s9", { name: "विज्ञान" })], [maths]);
    expect(view).toMatchObject({ routeId: null, name: { en: "विज्ञान", ne: "विज्ञान" } });
  });

  it("keeps an unmatched subject's art when starring moves it", () => {
    const unstarred = toHomeSubjectViews([homeSubject("a"), homeSubject("b")], []);
    const starred = toHomeSubjectViews(
      [homeSubject("a"), homeSubject("b", { starred: true, star_position: 0 })],
      [],
    );
    expect(starred.find((view) => view.subjectId === "b")?.art).toBe(unstarred[1]?.art);
  });

  it("reports zero percent when a subject has no ideas yet", () => {
    const [view] = toHomeSubjectViews([homeSubject("s1")], [maths]);
    expect(view?.percentLearnt).toBe(0);
  });
});
