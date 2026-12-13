import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  Banner,
  Chip,
  Header,
  LinkButton,
  ListRow,
  Screen,
  Segmented,
  StateView,
  Text,
  subjectFill,
  useQueryStateKind,
} from "@/components/ui";
import { StatusBadge } from "./components/StatusBadge";
import { cx } from "@/components/ui/cx";
import { useLocale } from "@/lib/locale";
import type { MessageKey } from "@keoshaa/i18n";

import { ReportProblemSheet } from "@/features/feedback/ReportProblemSheet";
import { chapterRefSchema, chapterTabSchema, routeParam } from "@/features/shared/route-params";

import { localized } from "./locale";
import { useSubject } from "./api";
import { ExamTab } from "./components/ExamTab";
import { ExerciseTab } from "./components/ExerciseTab";
import { SubjectMissing } from "./components/SubjectMissing";
import { getTopics } from "./mock";
import {
  chaptersFromIndex,
  mapTopicCard,
  useChapterFrame,
  useChapterTopics,
  useHideUpdateNotice,
  useSaveReadingPosition,
  useSubjectChapters,
} from "./study-api";
import type { TopicKind } from "./types";

const kindLabel: Record<TopicKind, MessageKey> = {
  video: "learn.kindVideo",
  notes: "learn.kindNotes",
  practice: "learn.kindPractice",
};
const kindIcon = { video: "video", notes: "notes", practice: "practice" } as const;
const kindTone = { video: "danger", notes: "sky", practice: "grape" } as const;

function ReportChapter({ chapterId }: { chapterId: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <>
      <LinkButton
        title={t("feedback.open")}
        onPress={() => setOpen(true)}
        className="mt-6 self-center"
      />
      <ReportProblemSheet
        visible={open}
        onClose={() => setOpen(false)}
        targetType="screen"
        targetId={`learn.chapter:${chapterId}`}
      />
    </>
  );
}

export function ChapterScreen({
  chapterRef,
  tab,
}: {
  chapterRef: string | string[] | undefined;
  tab?: string | string[] | undefined;
}) {
  const { t, locale, formatNumber } = useLocale();
  const requestedTab = routeParam(chapterTabSchema).parse(tab);
  const parsed = routeParam(chapterRefSchema).safeParse(chapterRef);
  const ref = parsed.success ? parsed.data : null;
  const { subject: base, ...state } = useSubject(ref?.subjectId ?? null);
  const chaptersQuery = useSubjectChapters(base?.subjectId, Boolean(base?.subjectId));
  const subject = (() => {
    if (!base) return undefined;
    if (!chaptersQuery.data?.chapters) return base;
    const mapped = chaptersFromIndex(chaptersQuery.data.chapters);
    return {
      ...base,
      chapters: mapped.chapters,
      doneCount: mapped.doneCount,
      currentPercent: mapped.currentPercent,
    };
  })();
  const chapter = subject?.chapters[ref?.index ?? -1];
  const chapterId = chapter?.chapterId;
  const topicsQuery = useChapterTopics(chapterId, Boolean(chapterId));
  const frameQuery = useChapterFrame(chapterId, Boolean(chapterId));
  const hasExam = frameQuery.data?.tabs.includes("exam") ?? false;
  const hasExercise = frameQuery.data?.tabs.includes("exercise") ?? false;
  const showTabs = hasExam || hasExercise;
  const activeTab =
    requestedTab === "exam" && hasExam
      ? "exam"
      : requestedTab === "exercise" && hasExercise
        ? "exercise"
        : "topics";
  const hideNotice = useHideUpdateNotice(chapterId ?? "");
  const savePosition = useSaveReadingPosition(chapterId ?? "");
  const topicsNeeded = Boolean(chapterId) && activeTab === "topics";
  const combined = {
    ...state,
    isPending:
      state.isPending || chaptersQuery.isPending || (topicsNeeded && topicsQuery.isPending),
    isError: state.isError || chaptersQuery.isError || (topicsNeeded && topicsQuery.isError),
    error: topicsQuery.error ?? chaptersQuery.error ?? state.error,
    refetch: () => {
      state.refetch();
      void chaptersQuery.refetch();
      void topicsQuery.refetch();
    },
  };
  const kind = useQueryStateKind({
    ...combined,
    hasData: topicsNeeded ? Boolean(topicsQuery.data) : Boolean(subject && chapter),
  });

  if (!subject || !chapter) return <SubjectMissing state={combined} />;

  const apiTopics = (topicsQuery.data?.topics ?? []).map(mapTopicCard);
  const notice = topicsQuery.data?.update_notice;
  const tabOptions = [
    { value: "topics" as const, label: t("exam.tabTopics") },
    ...(hasExam ? [{ value: "exam" as const, label: t("exam.tabExam") }] : []),
    ...(hasExercise ? [{ value: "exercise" as const, label: t("exam.tabExercise") }] : []),
  ];

  return (
    <Screen scroll edges={["top"]}>
      <Header title={localized(chapter.name, locale)} />
      <View className="mb-4 mt-2 flex-row items-center gap-2">
        <View className={cx("min-h-8 justify-center rounded-full px-3", subjectFill[subject.art])}>
          <Text variant="caption" className="font-ui-bold text-on-subject">
            {localized(subject.name, locale)}
          </Text>
        </View>
        <StatusBadge status={chapter.locked ? "locked" : "free"} />
      </View>

      {showTabs ? (
        <View className="mb-4">
          <Segmented
            label={t("exam.tabs")}
            value={activeTab}
            onChange={(next) => router.setParams({ tab: next })}
            options={tabOptions}
          />
        </View>
      ) : null}

      {chapter.chapterId && activeTab === "exam" ? (
        <ExamTab chapterId={chapter.chapterId} />
      ) : chapter.chapterId && activeTab === "exercise" ? (
        <ExerciseTab chapterId={chapter.chapterId} />
      ) : chapter.chapterId ? (
        kind === "loading" || kind === "error" || kind === "offline" ? (
          <StateView kind={kind} onRetry={combined.refetch} />
        ) : (
          <View className="gap-2">
            {notice && notice.count > 0 && !notice.hidden ? (
              <Banner className="mb-2">
                <Text variant="caption">
                  {t("learn.updateNotice", { n: formatNumber(notice.count) })}
                </Text>
                <LinkButton
                  small
                  title={t("learn.hideUpdateNotice")}
                  onPress={() => void hideNotice.mutateAsync()}
                  className="min-h-8 px-0"
                />
              </Banner>
            ) : null}
            {apiTopics.length === 0 ? (
              <StateView
                kind="empty"
                title={t("learn.contentSoonTitle")}
                message={t("learn.contentSoonBody")}
              />
            ) : (
              apiTopics.map((topic) => (
                <ListRow
                  key={topic.topicId ?? topic.index}
                  title={localized(topic.title, locale)}
                  subtitle={
                    topic.ideas != null
                      ? t("learn.topicIdeas", {
                          learnt: formatNumber(topic.learnt ?? 0),
                          total: formatNumber(topic.ideas),
                          due: formatNumber(topic.dueToday ?? 0),
                        })
                      : localized(topic.detail, locale)
                  }
                  icon={kindIcon[topic.kind]}
                  iconTone={kindTone[topic.kind]}
                  trailing={
                    <Chip
                      variant="chip"
                      label={t(kindLabel[topic.kind])}
                      tone={kindTone[topic.kind]}
                    />
                  }
                  onPress={() => {
                    if (topic.topicId && topic.stepSlug) {
                      savePosition.mutate({
                        topicId: topic.topicId,
                        stepSlug: topic.stepSlug,
                      });
                    }
                    router.push({
                      pathname: "/content/[ref]",
                      params: {
                        ref: `${subject.id}:${chapter.index}:${topic.index}`,
                      },
                    });
                  }}
                />
              ))
            )}
            <ReportChapter chapterId={chapter.chapterId} />
          </View>
        )
      ) : (
        <View className="gap-2">
          {getTopics().map((topic) => (
            <ListRow
              key={topic.index}
              title={localized(topic.title, locale)}
              subtitle={localized(topic.detail, locale)}
              icon={kindIcon[topic.kind]}
              iconTone={kindTone[topic.kind]}
              trailing={
                <Chip variant="chip" label={t(kindLabel[topic.kind])} tone={kindTone[topic.kind]} />
              }
              onPress={() =>
                router.push({
                  pathname: "/content/[ref]",
                  params: { ref: `${subject.id}:${chapter.index}:${topic.index}` },
                })
              }
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
