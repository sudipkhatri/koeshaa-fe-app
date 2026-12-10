import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icon, Text } from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { localized } from "@/features/learn/locale";
import { chapterRef } from "@/features/learn/progress";
import { useSubjectChapters } from "@/features/learn/study-api";
import type { Subject } from "@/features/learn/types";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useHome } from "../home-api";
import { findReadingChapter } from "../home-subjects";

/** Opens the chapter the student last read; hidden until the chapter is known. */
export function ContinueCard({ classSubjects }: { classSubjects: readonly Subject[] }) {
  const { t, locale } = useLocale();
  const { colors, scheme } = useTheme();
  const readingPosition = useHome().data?.continue;
  const subject = classSubjects.find(
    (candidate) => candidate.subjectId === readingPosition?.subject_id,
  );
  const subjectChapters = useSubjectChapters(subject?.subjectId, Boolean(subject)).data?.chapters;
  const reading =
    subjectChapters && readingPosition
      ? findReadingChapter(subjectChapters, readingPosition.chapter_id)
      : null;

  if (!subject || !reading) return null;
  const { chapter, index: chapterIndex } = reading;
  const subjectName = localized(subject.name, locale);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("home.continueReadingLabel", {
        chapter: chapter.name,
        subject: subjectName,
      })}
      onPress={() =>
        router.push({
          pathname: "/learn/chapter/[ref]",
          params: { ref: chapterRef(subject.id, chapterIndex) },
        })
      }
      className="mt-3 min-h-12 flex-row items-center gap-3 rounded-card bg-surface p-4 active:scale-95"
      style={cardShadow[scheme]}
    >
      <View className="flex-1 gap-1">
        <Text variant="caption">{t("home.continueReading")}</Text>
        <Text variant="title" numberOfLines={2}>
          {chapter.name}
        </Text>
        <Text variant="small">{subjectName}</Text>
      </View>
      <Icon name="chev" color={colors.textMuted} />
    </Pressable>
  );
}
