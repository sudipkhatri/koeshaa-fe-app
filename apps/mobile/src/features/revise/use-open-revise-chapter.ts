import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

import { useSubjects } from "@/features/learn/api";
import { chapterRef, findChapter } from "@/features/learn/progress";
import { subjectChaptersQuery } from "@/features/learn/study-api";
import { useApi } from "@/features/session/use-api";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import type { ReviseItem } from "./revise-items";

/**
 * Opens the chapter a Revise item belongs to. Chapter routes use the subject code and the chapter's
 * position, so the subject's chapter list is fetched (or read from cache) on tap.
 */
export function useOpenReviseChapter() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { subjects } = useSubjects();
  const { t } = useLocale();
  const showToast = useToast();

  return async ({ subject_id, chapter_id }: Pick<ReviseItem, "subject_id" | "chapter_id">) => {
    const subject = subjects.find((candidate) => candidate.subjectId === subject_id);
    if (!subject?.subjectId || !chapter_id) return showToast(t("revise.chapterGone"));
    let found;
    try {
      const { chapters } = await queryClient.fetchQuery(
        subjectChaptersQuery(api, subject.subjectId),
      );
      found = findChapter(chapters, chapter_id);
    } catch {
      return showToast(t("revise.openFailed"));
    }
    if (!found) return showToast(t("revise.chapterGone"));
    router.push({
      pathname: "/learn/chapter/[ref]",
      params: { ref: chapterRef(subject.id, found.index) },
    });
  };
}
