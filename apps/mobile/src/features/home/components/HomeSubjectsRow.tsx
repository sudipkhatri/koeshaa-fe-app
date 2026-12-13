import { View } from "react-native";

import { Skeleton, StateView, Text, useQueryStateKind } from "@/components/ui";
import type { Subject } from "@/features/learn/types";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useHome, useSetSubjectStarred } from "../home-api";
import { toHomeSubjectViews } from "../home-subjects";
import { HomeSubjectCard } from "./HomeSubjectCard";
import { SubjectCarousel } from "./SubjectCarousel";

/** The student's subjects from `/me/home`, starred first, each with a star toggle. */
export function HomeSubjectsRow({ classSubjects }: { classSubjects: readonly Subject[] }) {
  const { t } = useLocale();
  const showToast = useToast();
  const home = useHome();
  const setSubjectStarred = useSetSubjectStarred({
    onFailure: () => showToast(t("home.starFailed")),
  });
  const stateKind = useQueryStateKind({ ...home, hasData: Boolean(home.data) });

  if (stateKind === "loading") {
    return (
      <View
        className="flex-row gap-3 pb-3 pt-1"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t("ui.loading")}
        accessibilityState={{ busy: true }}
      >
        <Skeleton className="min-h-tile w-40 rounded-card" />
        <Skeleton className="min-h-tile w-40 rounded-card" />
      </View>
    );
  }
  if (stateKind) return <StateView kind={stateKind} onRetry={() => void home.refetch()} />;
  if (!home.data) return null;

  const subjects = toHomeSubjectViews(home.data.subjects, classSubjects);
  if (subjects.length === 0) return <Text variant="small">{t("learn.noSubjectsBody")}</Text>;

  return (
    <SubjectCarousel>
      {subjects.map((subject) => (
        <HomeSubjectCard
          key={subject.subjectId}
          subject={subject}
          onToggleStar={() =>
            setSubjectStarred.mutate({ subjectId: subject.subjectId, starred: !subject.starred })
          }
        />
      ))}
    </SubjectCarousel>
  );
}
