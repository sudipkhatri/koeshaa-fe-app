import { describe, expect, it } from "@jest/globals";

import { chapterStatus, findChapter, summariseChapters } from "./progress";
import type { Chapter, Subject } from "./types";

const chapter = (partial: Partial<Chapter> & Pick<Chapter, "index" | "name">): Chapter => ({
  ...partial,
});

describe("summariseChapters", () => {
  it("counts finished chapters and percent into the next", () => {
    const chapters = [
      chapter({
        index: 0,
        name: { en: "A", ne: "A" },
        ideasTotal: 10,
        learnt: 10,
        locked: false,
      }),
      chapter({
        index: 1,
        name: { en: "B", ne: "B" },
        ideasTotal: 20,
        learnt: 5,
        locked: false,
      }),
    ];
    expect(summariseChapters(chapters)).toEqual({ doneCount: 1, currentPercent: 25 });
  });
});

describe("chapterStatus", () => {
  it("uses API locked and progress when present", () => {
    const subject: Subject = {
      id: "science",
      art: "science",
      name: { en: "Science", ne: "Science" },
      chapters: [
        chapter({
          index: 0,
          name: { en: "Force", ne: "Force" },
          chapterId: "c1",
          locked: false,
          ideasTotal: 24,
          learnt: 24,
        }),
        chapter({
          index: 1,
          name: { en: "Pressure", ne: "Pressure" },
          chapterId: "c2",
          locked: false,
          ideasTotal: 26,
          learnt: 11,
          dueToday: 4,
        }),
        chapter({
          index: 2,
          name: { en: "Heat", ne: "Heat" },
          chapterId: "c3",
          locked: true,
          ideasTotal: 20,
          learnt: 0,
        }),
      ],
      doneCount: 1,
      currentPercent: 42,
    };
    expect(chapterStatus(subject, 0)).toBe("done");
    expect(chapterStatus(subject, 1)).toBe("inProgress");
    expect(chapterStatus(subject, 2)).toBe("locked");
  });
});

describe("findChapter", () => {
  const chapters = [{ id: "c1" }, { id: "c2" }];

  it("returns the chapter and its zero-based position", () => {
    expect(findChapter(chapters, "c2")).toEqual({ chapter: { id: "c2" }, index: 1 });
  });

  it("returns null when the chapter is no longer listed", () => {
    expect(findChapter(chapters, "gone")).toBeNull();
    expect(findChapter([], "c1")).toBeNull();
  });
});
