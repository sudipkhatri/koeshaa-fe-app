import type { components } from "@keoshaa/api-client";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Header,
  ListRow,
  ProgressRing,
  Screen,
  StateView,
  Text,
  subjectFill,
  useQueryStateKind,
} from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { routeParam, subjectIdSchema } from "@/features/shared/route-params";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { StatusBadge } from "./components/StatusBadge";
import { useSubject, type SubjectsState } from "./api";
import { SubjectArt } from "./components/SubjectArt";
import { SubjectMissing } from "./components/SubjectMissing";
import { UnlockSheet } from "./components/UnlockSheet";
import { localized } from "./locale";
import { FREE_CHAPTERS, LESSONS_PER_CHAPTER } from "./mock";
import { chapterRef, chapterStatus, subjectPercent } from "./progress";
import { chaptersFromIndex, useSubjectChapters } from "./study-api";
import type { Chapter, Subject } from "./types";

type ChapterIndexItem = components["schemas"]["ChapterIndexItem"];

export function SubjectScreen({ id }: { id: string | string[] | undefined }) {
  const { t, locale, formatNumber } = useLocale();
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const parsed = routeParam(subjectIdSchema).safeParse(id);
  const { subject: base, ...state } = useSubject(parsed.success ? parsed.data : null);
  const chaptersQuery = useSubjectChapters(base?.subjectId, Boolean(base?.subjectId));
  const subject = mergeSubjectChapters(base, chaptersQuery.data?.chapters);
  const chapterState: SubjectsState = {
    ...state,
    isPending: state.isPending || chaptersQuery.isPending,
    isError: state.isError || chaptersQuery.isError,
    error: chaptersQuery.error ?? state.error,
    refetch: () => {
      state.refetch();
      void chaptersQuery.refetch();
    },
  };

  if (!subject) return <SubjectMissing state={chapterState} />;
  if (subject.chapters.length === 0) {
    return (
      <Screen edges={["top"]}>
        <Header title={localized(subject.name, locale)} />
        <ChapterListState state={chapterState} pendingChapters={chaptersQuery.isPending} />
      </Screen>
    );
  }
  const percent = subjectPercent(subject);
  const freeCount = subject.chapters.filter((chapter) => chapter.locked !== true).length;

  return (
    <Screen edges={["top"]} className="px-0 pt-0">
      <View
        className={cx("overflow-hidden rounded-b-band px-4 pb-6 pt-1", subjectFill[subject.art])}
      >
        <View
          className="absolute -right-6 -top-2 opacity-20"
          style={{ transform: [{ rotate: "12deg" }] }}
        >
          <SubjectArt subject={subject.art} size={180} ink={colors.onSubject} />
        </View>
        <Header title={localized(subject.name, locale)} onSubject />
        <View className="mt-2 flex-row items-center gap-4">
          <View className="h-16 w-16 items-center justify-center rounded-xl bg-on-subject">
            <SubjectArt subject={subject.art} size={44} ink={colors.subject[subject.art]} />
          </View>
          <View className="flex-1">
            <Text className="text-button font-ui-bold text-on-subject">
              {t("learn.chaptersDone", {
                done: formatNumber(subject.doneCount),
                total: formatNumber(subject.chapters.length),
              })}
            </Text>
            <Text variant="caption" className="text-on-subject">
              {t("learn.freeStart", { n: formatNumber(freeCount || FREE_CHAPTERS) })}
            </Text>
          </View>
          <ProgressRing
            percent={percent}
            size={64}
            stroke={8}
            color={colors.onSubject}
            label={t("common.percent", { n: formatNumber(percent) })}
            accessibilityLabel={t("common.percent", { n: formatNumber(percent) })}
          />
        </View>
      </View>
      <ScrollView contentContainerClassName="gap-2 px-4 pb-6 pt-4">
        {subject.chapters.map((chapter) => {
          const status = chapterStatus(subject, chapter.index);
          const locked = status === "locked";
          const ringPercent =
            status === "inProgress" && (chapter.ideasTotal ?? 0) > 0
              ? Math.round(((chapter.learnt ?? 0) / (chapter.ideasTotal ?? 1)) * 100)
              : subject.currentPercent;
          return (
            <ListRow
              key={chapter.chapterId ?? chapter.index}
              title={localized(chapter.name, locale)}
              subtitle={chapterSubtitle(chapter, t, formatNumber)}
              leading={
                <View
                  className={cx(
                    "h-10 w-10 items-center justify-center rounded-md",
                    locked ? "bg-surface-muted" : subjectFill[subject.art],
                  )}
                >
                  <Text
                    className={cx(
                      "text-button font-ui-bold",
                      locked ? "text-text-muted" : "text-on-subject",
                    )}
                  >
                    {formatNumber(chapter.index + 1)}
                  </Text>
                </View>
              }
              badge={
                <StatusBadge
                  status={status}
                  percent={ringPercent}
                  ringColor={colors.subject[subject.art]}
                />
              }
              onPress={() =>
                locked
                  ? setSheetOpen(true)
                  : router.push({
                      pathname: "/learn/chapter/[ref]",
                      params: { ref: chapterRef(subject.id, chapter.index) },
                    })
              }
              trailing={locked ? <></> : undefined}
            />
          );
        })}
      </ScrollView>
      <UnlockSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </Screen>
  );
}

function mergeSubjectChapters(
  subject: Subject | undefined,
  items: ChapterIndexItem[] | undefined,
): Subject | undefined {
  if (!subject) return undefined;
  if (!items) return subject;
  const mapped = chaptersFromIndex(items);
  return {
    ...subject,
    chapters: mapped.chapters,
    doneCount: mapped.doneCount,
    currentPercent: mapped.currentPercent,
  };
}

function chapterSubtitle(
  chapter: Chapter,
  t: ReturnType<typeof useLocale>["t"],
  formatNumber: ReturnType<typeof useLocale>["formatNumber"],
): string | undefined {
  if (chapter.ideasTotal != null) {
    if ((chapter.learnt ?? 0) >= chapter.ideasTotal && chapter.ideasTotal > 0) {
      return t("learn.allIdeasLearnt", { n: formatNumber(chapter.ideasTotal) });
    }
    if ((chapter.learnt ?? 0) > 0) {
      return t("learn.ideasProgress", {
        learnt: formatNumber(chapter.learnt ?? 0),
        total: formatNumber(chapter.ideasTotal),
        due: formatNumber(chapter.dueToday ?? 0),
      });
    }
    return t("learn.ideasNotStarted", {
      total: formatNumber(chapter.ideasTotal),
      videos: formatNumber(chapter.videoCount ?? 0),
    });
  }
  if (chapter.chapterId) return undefined;
  return t("learn.lessons", { n: formatNumber(LESSONS_PER_CHAPTER) });
}

function ChapterListState({
  state,
  pendingChapters,
}: {
  state: SubjectsState;
  pendingChapters: boolean;
}) {
  const { t } = useLocale();
  const kind = useQueryStateKind({
    ...state,
    isPending: state.isPending || pendingChapters,
    hasData: false,
  });
  if (kind === "loading" || kind === "error" || kind === "offline") {
    return <StateView kind={kind} onRetry={state.refetch} />;
  }
  return (
    <StateView
      kind="empty"
      title={t("learn.noChaptersTitle")}
      message={t("learn.noChaptersBody")}
    />
  );
}
