import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import {
  Chip,
  Icon,
  LinkButton,
  ListRow,
  Screen,
  Skeleton,
  StateView,
  Text,
  useQueryStateKind,
} from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { SubjectsGate } from "@/features/learn/components/SubjectsGate";
import { useClassInfo } from "@/features/enrollment/api";
import { useSubjectsWithFreeSlice } from "@/features/learn/api";
import { useProfile } from "@/features/me/api";
import { ClassPill } from "@/features/session";
import { SubjectCard } from "@/features/learn/components/SubjectGrid";
import { StatusBadge } from "@/features/learn/components/StatusBadge";
import { SubjectSquare } from "@/features/learn/components/SubjectSquare";
import { localized } from "@/features/learn/locale";
import { chapterRef } from "@/features/learn/progress";
import { isMockMode } from "@/lib/config";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { ParentHomeScreen } from "@/features/parent";

import { ContinueCard } from "./components/ContinueCard";
import { ContinueHero } from "./components/ContinueHero";
import { DailyGoal } from "./components/DailyGoal";
import { HomeSubjectsRow } from "./components/HomeSubjectsRow";
import { PromptNudge } from "./components/PromptNudge";
import { SubjectCarousel } from "./components/SubjectCarousel";
import { TodayShell } from "./components/TodayShell";
import { DevSheet } from "./DevSheet";
import { FIRST_LOAD_MS, STREAK_DAYS } from "./mock";
import { usePromptDismissals } from "@/features/learn/study-reads-api";

import { homePrompt, useOpenPrompts } from "./prompts-api";

/** Developer shortcut states (long-press the avatar in a dev build). */
type ForcedState = "loading" | "offline" | null;

function HomeSkeleton() {
  const { t } = useLocale();
  return (
    <View
      className="gap-4 px-4 pt-4"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("ui.loading")}
      accessibilityState={{ busy: true }}
    >
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-48 rounded-card" />
      <Skeleton className="h-6 w-1/2" />
      <View className="flex-row gap-3">
        <Skeleton className="h-40 flex-1 rounded-card" />
        <Skeleton className="h-40 flex-1 rounded-card" />
      </View>
    </View>
  );
}

export function HomeScreen() {
  const { t, locale, formatNumber } = useLocale();
  const { scheme, setPreference, colors } = useTheme();
  const profile = useProfile();
  const isStudent = profile.data?.role === "student";
  const prompts = useOpenPrompts(isStudent);
  const dismissals = usePromptDismissals(isStudent);
  const subjectsState = useSubjectsWithFreeSlice();
  const classInfo = useClassInfo();
  const [forced, setForced] = useState<ForcedState>(null);
  const [devOpen, setDevOpen] = useState(false);
  const name = profile.data?.name ?? "";
  const profileKind = useQueryStateKind({ ...profile, hasData: !!profile.data });
  const subjectsKind = useQueryStateKind({ ...subjectsState, hasData: subjectsState.hasClass });
  const kind = forced ?? profileKind ?? subjectsKind;
  const openPrompt = homePrompt(prompts.data, profile.data?.secondDeviceNotice ?? false);
  const retry = () => {
    setForced(null);
    void profile.refetch();
    void prompts.refetch();
    subjectsState.refetch();
  };

  useEffect(() => {
    if (forced !== "loading") return;
    const timer = setTimeout(() => setForced(null), FIRST_LOAD_MS);
    return () => clearTimeout(timer);
  }, [forced]);

  if (profile.data?.role === "parent") {
    return <ParentHomeScreen />;
  }

  return (
    <Screen edges={["top"]} className="px-0 pt-0">
      <View className="flex-row items-center gap-3 px-4 pt-2">
        <Pressable
          accessible={false}
          delayLongPress={650}
          onLongPress={__DEV__ ? () => setDevOpen(true) : undefined}
          className="h-12 w-12 items-center justify-center rounded-full bg-reward"
        >
          <Text variant="title" className="text-on-reward">
            {(name[0] ?? "A").toUpperCase()}
          </Text>
        </Pressable>
        <View className="flex-1">
          <Text variant="caption">{t("home.greeting")}</Text>
          <Text variant="greeting" accessibilityRole="header">
            {t("home.namaste", { name })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("home.switchTheme")}
          onPress={() => setPreference(scheme === "dark" ? "light" : "dark")}
          className="h-12 w-12 items-center justify-center rounded-full bg-surface active:scale-90"
          style={cardShadow[scheme]}
        >
          <Icon name="moon" color={colors.text} />
        </Pressable>
      </View>

      {kind === "loading" ? (
        <HomeSkeleton />
      ) : kind !== null ? (
        <View className="px-4">
          <StateView kind={kind} onRetry={retry} />
        </View>
      ) : (
        <ScrollView contentContainerClassName="px-4 pb-6 pt-5">
          <View className="mb-4 flex-row flex-wrap gap-2">
            <ClassPill onPress={() => router.push("/me/enrolment")} />
            {isMockMode() ? (
              <Chip
                label={t("home.streak", { n: formatNumber(STREAK_DAYS) })}
                tone="reward"
                icon="flame"
                accessibilityLabel={t("home.streakLabel", { n: formatNumber(STREAK_DAYS) })}
              />
            ) : null}
          </View>

          {openPrompt ? <PromptNudge prompt={openPrompt} /> : null}
          {!openPrompt && dismissals.data && dismissals.data.length > 0 ? (
            <Text variant="caption" muted className="mb-3">
              {t("prompts.dismissalsNote", { n: formatNumber(dismissals.data.length) })}
            </Text>
          ) : null}

          <SubjectsGate state={subjectsState}>
            {(subjects) => {
              const current = subjects.find((s) => s.currentPercent > 0) ?? subjects[0];
              return (
                <>
                  {isMockMode() ? (
                    current ? (
                      <ContinueHero subject={current} />
                    ) : null
                  ) : (
                    <>
                      <TodayShell />
                      <ContinueCard classSubjects={subjects} />
                    </>
                  )}

                  <View className="mb-3 mt-6 flex-row items-center justify-between">
                    <Text variant="section" accessibilityRole="header">
                      {t("home.yourSubjects")}
                    </Text>
                    <LinkButton
                      title={t("common.seeAll")}
                      onPress={() => router.navigate("/learn")}
                      className="min-h-10"
                    />
                  </View>
                  {isMockMode() ? (
                    <SubjectCarousel>
                      {subjects.map((subject) => (
                        <SubjectCard key={subject.id} subject={subject} compact />
                      ))}
                    </SubjectCarousel>
                  ) : (
                    <HomeSubjectsRow classSubjects={subjects} />
                  )}

                  <View className="mb-3 mt-3 flex-row items-center justify-between">
                    <Text variant="section" accessibilityRole="header">
                      {t("home.freeChapters")}
                    </Text>
                    <Text variant="small">
                      {t("common.classN", { n: formatNumber(classInfo.data?.grade ?? 0) })}
                    </Text>
                  </View>
                  <View className="gap-2">
                    {subjects.map((subject) => {
                      const first = subject.chapters[0];
                      if (!first) return null;
                      return (
                        <ListRow
                          key={subject.id}
                          title={localized(first.name, locale)}
                          subtitle={localized(subject.name, locale)}
                          leading={<SubjectSquare subject={subject.art} />}
                          badge={<StatusBadge status="free" />}
                          onPress={() =>
                            router.push({
                              pathname: "/learn/chapter/[ref]",
                              params: { ref: chapterRef(subject.id, 0) },
                            })
                          }
                        />
                      );
                    })}
                  </View>
                  {isMockMode() ? <DailyGoal /> : null}
                </>
              );
            }}
          </SubjectsGate>
        </ScrollView>
      )}
      {__DEV__ ? (
        <DevSheet
          visible={devOpen}
          onClose={() => setDevOpen(false)}
          onSkeleton={() => setForced("loading")}
          onOffline={() => setForced("offline")}
        />
      ) : null}
    </Screen>
  );
}
