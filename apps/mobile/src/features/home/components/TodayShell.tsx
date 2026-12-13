import { View } from "react-native";

import { Text } from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useDailySetToday, usePracticeCandidates, useWeek } from "@/features/learn/study-api";
import { useFirstMinute, useOverview } from "@/features/learn/study-reads-api";
import { choiceList } from "@/features/play/question";

import { TodayPracticeActions } from "./TodayPracticeActions";

/**
 * Home Today. A first-minute item with choices can be marked seen.
 * Today’s ten still cannot be built or answered: candidates and cards omit the question text.
 */
export function TodayShell() {
  const { t, formatNumber } = useLocale();
  const { scheme } = useTheme();
  const daily = useDailySetToday();
  const candidates = usePracticeCandidates();
  const week = useWeek();
  const firstMinute = useFirstMinute();
  const overview = useOverview();

  if (daily.isPending || candidates.isPending) {
    return (
      <View
        className="mb-2 min-h-28 justify-center rounded-card bg-hero px-4 py-5"
        style={cardShadow[scheme]}
        accessibilityRole="progressbar"
        accessibilityState={{ busy: true }}
      >
        <Text variant="caption" className="text-on-subject">
          {t("home.loading")}
        </Text>
      </View>
    );
  }

  if (daily.isError || candidates.isError) {
    return null;
  }

  const set = daily.data;
  const due = candidates.data?.due_count ?? 0;
  const size = set?.size ?? candidates.data?.set_size ?? 10;
  const answered = set?.answered ?? 0;
  const finished = Boolean(set?.finished_at);

  return (
    <View
      className="mb-2 gap-2 overflow-hidden rounded-card bg-hero px-4 pb-4 pt-5"
      style={cardShadow[scheme]}
    >
      <Text variant="caption" className="font-ui-semibold text-on-subject">
        {t("home.todayEyebrow")}
      </Text>
      <Text variant="lead" accessibilityRole="header" className="text-on-subject">
        {finished
          ? t("home.todayDoneTitle")
          : set
            ? t("home.todayInProgressTitle")
            : t("home.todayReadyTitle")}
      </Text>
      <Text variant="small" className="text-on-subject">
        {set
          ? t("home.todayProgress", {
              answered: formatNumber(answered),
              total: formatNumber(size),
            })
          : t("home.todayDue", { n: formatNumber(due) })}
      </Text>
      {set ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t("home.todayProgress", {
            answered: formatNumber(answered),
            total: formatNumber(size),
          })}
          accessibilityValue={{
            min: 0,
            max: size,
            now: answered,
          }}
          className="mt-1 h-2.5 overflow-hidden rounded-full"
        >
          <View className="absolute inset-0 bg-on-subject opacity-30" />
          <View
            className="h-full rounded-full bg-reward"
            style={{ width: `${size > 0 ? Math.min(100, (answered / size) * 100) : 0}%` }}
          />
        </View>
      ) : null}
      {week.data ? (
        <Text variant="caption" className="mt-1 text-on-subject opacity-80">
          {t("home.weekStreak", {
            streak: formatNumber(week.data.streak),
            studied: formatNumber(week.data.studied_count),
          })}
        </Text>
      ) : (
        <Text variant="caption" className="mt-1 text-on-subject opacity-80">
          {t("home.todayCardsSoon")}
        </Text>
      )}
      <Text variant="caption" className="mt-1 text-on-subject opacity-80">
        {t("home.todayWritesSoon")}
      </Text>
      {firstMinute.data &&
      firstMinute.data.items.length > 0 &&
      choiceList(firstMinute.data.items[0]?.options) === null ? (
        <Text variant="caption" className="mt-1 text-on-subject opacity-80">
          {t("home.firstMinuteReady", { n: formatNumber(firstMinute.data.items.length) })}
        </Text>
      ) : null}
      {overview.data && overview.data.pending_change_requests.length > 0 ? (
        <Text variant="caption" className="mt-1 text-on-subject opacity-80">
          {t("home.pendingChanges", {
            n: formatNumber(overview.data.pending_change_requests.length),
          })}
        </Text>
      ) : null}
      <TodayPracticeActions set={set} firstMinute={firstMinute.data} />
    </View>
  );
}
