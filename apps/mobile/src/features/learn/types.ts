import type { SubjectId } from "@keoshaa/tokens";

export interface Bilingual {
  en: string;
  ne: string;
}

export interface Chapter {
  /** Zero-based position in the subject. */
  index: number;
  name: Bilingual;
  /** Backend chapter id when known (API or free-slice). Demo chapters omit it. */
  chapterId?: string;
  /** From `/me/subjects/{id}/chapters`. When set, UI uses this instead of the free-slice heuristic. */
  locked?: boolean;
  learnt?: number;
  ideasTotal?: number;
  dueToday?: number;
  videoCount?: number;
  reviewed?: boolean;
}

export interface Subject {
  /** Route and list key: the backend subject code (or the demo id in mock mode). */
  id: string;
  /** Curriculum subject ULID for `/me/subjects/{subject_id}/…`. Missing in mock mode. */
  subjectId?: string;
  /** Colour and illustration. */
  art: SubjectId;
  name: Bilingual;
  chapters: readonly Chapter[];
  /** Chapters finished, in order from the first. */
  doneCount: number;
  /** Percent into the chapter that follows the finished ones, if started. */
  currentPercent: number;
}

export type TopicKind = "video" | "notes" | "practice";

export interface Topic {
  index: number;
  kind: TopicKind;
  title: Bilingual;
  detail: Bilingual;
  /** Backend topic id when listed from the API. */
  topicId?: string;
  learnt?: number;
  ideas?: number;
  dueToday?: number;
  hasVideo?: boolean;
  stepSlug?: string | null;
}

export type ChapterStatus = "done" | "inProgress" | "free" | "locked";
