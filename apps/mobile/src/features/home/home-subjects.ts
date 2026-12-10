import type { components } from "@keoshaa/api-client";
import type { SubjectId } from "@keoshaa/tokens";

import { percentLearnt } from "@/features/learn/progress";
import type { Bilingual, Subject } from "@/features/learn/types";

export type HomeRead = components["schemas"]["HomeRead"];
type HomeSubject = components["schemas"]["HomeSubject"];
type TierProgress = components["schemas"]["TierProgress"];
type ChapterIndexItem = components["schemas"]["ChapterIndexItem"];

/** Art for a Home subject missing from the class list; fixed so starring never recolours it. */
const UNMATCHED_SUBJECT_ART: SubjectId = "english";

export interface HomeSubjectView {
  subjectId: string;
  /** Subject code used in Learn routes; null when the subject is not in the student's class. */
  routeId: string | null;
  art: SubjectId;
  name: Bilingual;
  starred: boolean;
  ideasLearnt: number;
  ideasTotal: number;
  percentLearnt: number;
}

export function sumTierProgress(tiers: Record<string, TierProgress>): {
  learnt: number;
  total: number;
} {
  return Object.values(tiers).reduce(
    (sum, tier) => ({ learnt: sum.learnt + tier.learnt, total: sum.total + tier.total }),
    { learnt: 0, total: 0 },
  );
}

/** Starred subjects first, by star position; the rest keep the server's order. */
export function orderHomeSubjects(subjects: readonly HomeSubject[]): HomeSubject[] {
  const starred = subjects
    .filter((subject) => subject.starred)
    .sort((a, b) => (a.star_position ?? 0) - (b.star_position ?? 0));
  return [...starred, ...subjects.filter((subject) => !subject.starred)];
}

/** Home with one subject starred or unstarred, as the server will return it. */
export function withSubjectStarred(home: HomeRead, subjectId: string, starred: boolean): HomeRead {
  const highestStarPosition = Math.max(
    -1,
    ...home.subjects.map((subject) => subject.star_position ?? -1),
  );
  return {
    ...home,
    subjects: home.subjects.map((subject) => {
      if (subject.id !== subjectId || subject.starred === starred) return subject;
      return { ...subject, starred, star_position: starred ? highestStarPosition + 1 : null };
    }),
  };
}

/** The chapter the student was reading and its position, or null when it is no longer listed. */
export function findReadingChapter(
  chapters: readonly ChapterIndexItem[],
  chapterId: string,
): { chapter: ChapterIndexItem; index: number } | null {
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  const chapter = chapters[index];
  return chapter ? { chapter, index } : null;
}

/** Home with one subject put back exactly as it was, leaving every other subject alone. */
export function withSubjectRestored(home: HomeRead, subjectBefore: HomeSubject): HomeRead {
  return {
    ...home,
    subjects: home.subjects.map((subject) =>
      subject.id === subjectBefore.id ? subjectBefore : subject,
    ),
  };
}

/** Home subjects in display order, with the art, bilingual name and route of the class subject. */
export function toHomeSubjectViews(
  subjects: readonly HomeSubject[],
  classSubjects: readonly Subject[],
): HomeSubjectView[] {
  return orderHomeSubjects(subjects).map((subject) => {
    const classSubject = classSubjects.find((candidate) => candidate.subjectId === subject.id);
    const progress = sumTierProgress(subject.learnt_by_tier);
    return {
      subjectId: subject.id,
      routeId: classSubject?.id ?? null,
      art: classSubject?.art ?? UNMATCHED_SUBJECT_ART,
      name: classSubject?.name ?? { en: subject.name, ne: subject.name },
      starred: subject.starred,
      ideasLearnt: progress.learnt,
      ideasTotal: progress.total,
      percentLearnt: percentLearnt(progress.learnt, progress.total),
    };
  });
}
