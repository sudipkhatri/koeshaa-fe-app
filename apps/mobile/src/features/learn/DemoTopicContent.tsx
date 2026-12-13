import { router } from "expo-router";
import { View } from "react-native";

import { Button, Header, Mascot, Screen, Text, subjectFill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { contentRefSchema, routeParam } from "@/features/shared/route-params";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useSubject } from "./api";
import {
  NotesPlaceholder,
  PracticePlaceholder,
  VideoPlaceholder,
} from "./components/ContentPlaceholders";
import { SubjectMissing } from "./components/SubjectMissing";
import { localized } from "./locale";
import { getTopics } from "./mock";
import type { TopicKind } from "./types";

const hint: Record<
  TopicKind,
  "learn.contentVideo" | "learn.contentNotes" | "learn.contentPractice"
> = {
  video: "learn.contentVideo",
  notes: "learn.contentNotes",
  practice: "learn.contentPractice",
};

/** Placeholder for a lesson: the real video, notes and questions come with the content backend. */
export function DemoTopicContent({ contentRef }: { contentRef: string | string[] | undefined }) {
  const { t, locale } = useLocale();
  const toast = useToast();
  const parsed = routeParam(contentRefSchema).safeParse(contentRef);
  const ref = parsed.success ? parsed.data : null;
  const { subject, ...state } = useSubject(ref?.subjectId ?? null);
  const chapter = subject?.chapters[ref?.chapter ?? -1];
  const topic = getTopics()[ref?.topic ?? -1];
  if (!subject || !chapter || !topic) return <SubjectMissing state={state} />;

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <Button
          title={t("learn.markDone")}
          icon="check"
          size="lg"
          onPress={() => {
            router.back();
            toast(t("learn.doneToast"));
          }}
        />
      }
    >
      <Header title={localized(topic.title, locale)} />
      <View
        className={cx(
          "min-h-8 self-start justify-center rounded-full px-3",
          subjectFill[subject.art],
        )}
      >
        <Text variant="caption" className="font-ui-bold text-on-subject">
          {localized(chapter.name, locale)}
        </Text>
      </View>
      {topic.kind === "video" ? (
        <VideoPlaceholder label={t("learn.playVideo")} />
      ) : topic.kind === "notes" ? (
        <NotesPlaceholder />
      ) : (
        <PracticePlaceholder />
      )}
      <View className="items-center gap-3">
        <Mascot mood="sleepy" size={80} />
        <Text variant="heading" accessibilityRole="header" className="text-center">
          {t("learn.contentTitle")}
        </Text>
        <Text muted className="text-center">
          {t(hint[topic.kind])}
        </Text>
      </View>
    </Screen>
  );
}
