import { useState } from "react";
import { Linking, View } from "react-native";

import {
  Button,
  Header,
  Mascot,
  Screen,
  StateView,
  Text,
  subjectFill,
  useQueryStateKind,
} from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { contentRefSchema, routeParam } from "@/features/shared/route-params";
import { useLocale } from "@/lib/locale";

import { useSubject } from "./api";
import { chaptersFromIndex, mapTopicCard, useChapterTopics, useSubjectChapters } from "./study-api";
import { useTopic, useVideoSource } from "./study-reads-api";

/** Live topic reader: head, overview, steps; signed video link when a step is ready. */
export function LiveTopicContent({ contentRef }: { contentRef: string | string[] | undefined }) {
  const { t, formatNumber } = useLocale();
  const [videoOpenFailed, setVideoOpenFailed] = useState(false);
  const parsed = routeParam(contentRefSchema).safeParse(contentRef);
  const ref = parsed.success ? parsed.data : null;
  const { subject: base, ...state } = useSubject(ref?.subjectId ?? null);
  const chaptersQuery = useSubjectChapters(base?.subjectId, Boolean(base?.subjectId));
  const subject = (() => {
    if (!base) return undefined;
    if (!chaptersQuery.data?.chapters) return base;
    return { ...base, chapters: chaptersFromIndex(chaptersQuery.data.chapters).chapters };
  })();
  const chapter = subject?.chapters[ref?.chapter ?? -1];
  const topicsQuery = useChapterTopics(chapter?.chapterId, Boolean(chapter?.chapterId));
  const topicCard = (topicsQuery.data?.topics ?? []).map(mapTopicCard)[ref?.topic ?? -1];
  const topicId = topicCard?.topicId;
  const topicQuery = useTopic(topicId, Boolean(topicId));
  const videoStep = topicQuery.data?.steps.find((step) => step.video_ready && step.video_id);
  const videoSource = useVideoSource(
    videoStep?.video_id ?? undefined,
    Boolean(videoStep?.video_id),
  );

  const combined = {
    ...state,
    isPending:
      state.isPending ||
      (Boolean(base?.subjectId) && chaptersQuery.isPending) ||
      (Boolean(chapter?.chapterId) && topicsQuery.isPending) ||
      (Boolean(topicId) && topicQuery.isPending),
    isError:
      state.isError ||
      (Boolean(base?.subjectId) && chaptersQuery.isError) ||
      (Boolean(chapter?.chapterId) && topicsQuery.isError) ||
      (Boolean(topicId) && topicQuery.isError),
    error: topicQuery.error ?? topicsQuery.error ?? chaptersQuery.error ?? state.error,
    refetch: () => {
      state.refetch();
      void chaptersQuery.refetch();
      void topicsQuery.refetch();
      void topicQuery.refetch();
    },
  };
  const kind = useQueryStateKind({
    ...combined,
    hasData: topicId ? Boolean(topicQuery.data) : Boolean(subject && chapter && topicCard),
  });

  if (combined.isPending || combined.isError) {
    return (
      <Screen edges={["top"]}>
        <Header />
        <StateView kind={kind ?? "loading"} onRetry={combined.refetch} />
      </Screen>
    );
  }

  if (!subject || !chapter || !topicId) {
    return (
      <Screen edges={["top"]}>
        <Header />
        <StateView
          kind="empty"
          title={t("learn.contentSoonTitle")}
          message={t("learn.contentSoonBody")}
        />
      </Screen>
    );
  }

  if (!topicQuery.data) {
    return (
      <Screen edges={["top"]}>
        <Header />
        <StateView kind={kind ?? "loading"} onRetry={combined.refetch} />
      </Screen>
    );
  }

  const head = topicQuery.data.topic;
  const steps = topicQuery.data.steps;

  return (
    <Screen scroll edges={["top", "bottom"]}>
      <Header title={head.name} />
      <View
        className={cx(
          "min-h-8 self-start justify-center rounded-full px-3",
          subjectFill[subject.art],
        )}
      >
        <Text variant="caption" className="font-ui-bold text-on-subject">
          {topicQuery.data.chapter.name}
        </Text>
      </View>
      {head.overview ? (
        <Text muted className="mt-3">
          {head.overview}
        </Text>
      ) : null}
      <Text variant="caption" className="mt-4 font-ui-semibold">
        {t("learn.topicSteps", { n: formatNumber(steps.length) })}
      </Text>
      <Text variant="caption" muted className="mt-2">
        {t("learn.quickCheckLater")}
      </Text>
      {videoStep ? (
        <View className="mt-3 gap-1">
          {videoSource.isPending ? (
            <Text variant="caption" muted>
              {t("learn.videoLoading")}
            </Text>
          ) : videoSource.isError ? (
            <Text variant="caption" className="text-on-danger-tint">
              {t("learn.videoFailed")}
            </Text>
          ) : videoSource.data ? (
            <View className="gap-2">
              <Text variant="caption" muted>
                {t("learn.videoReady")}
              </Text>
              {videoSource.data.url ? (
                <Button
                  title={t("learn.playVideo")}
                  onPress={() => {
                    const url = videoSource.data?.url;
                    if (!url) return;
                    setVideoOpenFailed(false);
                    void Linking.openURL(url).catch(() => setVideoOpenFailed(true));
                  }}
                />
              ) : null}
              {videoOpenFailed ? (
                <Text variant="caption" className="text-on-danger-tint">
                  {t("learn.videoFailed")}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : (
        <View className="mt-4 items-center gap-3">
          <Mascot mood="sleepy" size={80} />
          <Text muted className="text-center">
            {t("learn.contentNotes")}
          </Text>
        </View>
      )}
    </Screen>
  );
}
