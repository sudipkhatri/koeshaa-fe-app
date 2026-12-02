import { FREE_CHAPTERS } from "./mock";
import type { Chapter, ChapterStatus, Subject } from "./types";

export function subjectPercent(subject: Subject): number {
  if (subject.chapters.length === 0) return 0;
  return Math.round((subject.doneCount * 100 + subject.currentPercent) / subject.chapters.length);
}

function chapterDone(chapter: Chapter): boolean {
  const total = chapter.ideasTotal ?? 0;
  const learnt = chapter.learnt ?? 0;
  return total > 0 && learnt >= total;
}

export function chapterStatus(subject: Subject, index: number): ChapterStatus {
  const chapter = subject.chapters[index];
  if (!chapter) return "locked";
  if (chapter.locked === true) return "locked";
  if (chapter.locked === false || chapter.chapterId) {
    if (chapterDone(chapter)) return "done";
    if ((chapter.learnt ?? 0) > 0 || (chapter.dueToday ?? 0) > 0) return "inProgress";
    return "free";
  }
  if (index < subject.doneCount) return "done";
  if (index === subject.doneCount && subject.currentPercent > 0) return "inProgress";
  return index >= FREE_CHAPTERS ? "locked" : "free";
}

export function chaptersDoneTotal(subjects: readonly Subject[]): number {
  return subjects.reduce((sum, subject) => sum + subject.doneCount, 0);
}

export function summariseChapters(chapters: readonly Chapter[]): {
  doneCount: number;
  currentPercent: number;
} {
  let doneCount = 0;
  for (const chapter of chapters) {
    if (chapterDone(chapter)) doneCount += 1;
    else break;
  }
  const current = chapters[doneCount];
  const total = current?.ideasTotal ?? 0;
  const learnt = current?.learnt ?? 0;
  const currentPercent = total > 0 ? Math.round((learnt / total) * 100) : 0;
  return { doneCount, currentPercent };
}

/** "math:0" style route reference: subject id and zero-based chapter index. */
export function chapterRef(subjectId: string, index: number): string {
  return `${subjectId}:${index}`;
}

export function parseChapterRef(ref: string): { subjectId: string; index: number } | null {
  const [subjectId, rawIndex] = ref.split(":");
  const index = Number(rawIndex);
  return subjectId && Number.isInteger(index) && index >= 0 ? { subjectId, index } : null;
}
