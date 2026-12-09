import type { MessageKey } from "@keoshaa/i18n";
import { ActivityIndicator, FlatList, View } from "react-native";

import { Card, Header, Icon, Screen, StateView, Text, useQueryStateKind } from "@/components/ui";
import { formatDay } from "@/features/shared/format-day";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useSparks, type SparkEntry, type SparkReason } from "./api";

const reasonLabel: Record<SparkReason, MessageKey> = {
  idea_learnt: "sparks.reasonIdeaLearnt",
  self_mark: "sparks.reasonSelfMark",
  reproved: "sparks.reasonReproved",
  mistake_fixed: "sparks.reasonMistakeFixed",
  today10: "sparks.reasonToday10",
};

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 items-center rounded-lg bg-surface-muted px-1 py-3">
      <Text variant="title">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

function EntryRow({ entry }: { entry: SparkEntry }) {
  const { t, locale, formatNumber } = useLocale();
  const { colors } = useTheme();
  const status = entry.paid_on
    ? t("sparks.paidOn", { date: formatDay(entry.paid_on, locale) })
    : t("sparks.waiting");
  return (
    <View className="flex-row items-center gap-3 rounded-card bg-surface p-4">
      <Icon name="spark" color={colors.reward} />
      <View className="min-w-0 flex-1">
        <Text className="font-ui-semibold">{t(reasonLabel[entry.reason])}</Text>
        <Text variant="caption" muted>
          {formatDay(entry.day, locale)} · {status}
        </Text>
      </View>
      <Text
        className="font-ui-bold"
        accessibilityLabel={t("sparks.amountLabel", { n: formatNumber(entry.amount) })}
      >
        {t("sparks.amount", { n: formatNumber(entry.amount) })}
      </Text>
    </View>
  );
}

export function SparksScreen() {
  const { t, formatNumber } = useLocale();
  const { colors } = useTheme();
  const sparks = useSparks();
  const pages = sparks.data?.pages ?? [];
  const balance = pages[0]?.balance;
  const entries = pages.flatMap((page) => page.entries);
  const kind = useQueryStateKind({ ...sparks, hasData: sparks.data !== undefined });

  return (
    <Screen edges={["top"]} className="px-0">
      <View className="px-4">
        <Header title={t("sparks.title")} />
      </View>
      {kind !== null || !balance ? (
        <View className="px-4">
          <StateView kind={kind ?? "loading"} onRetry={() => void sparks.refetch()} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(entry) => entry.id}
          contentContainerClassName="gap-2.5 px-4 pb-8"
          ListHeaderComponent={
            <Card className="mb-3">
              <Text muted variant="small" className="mb-3">
                {t("sparks.intro")}
              </Text>
              <View className="flex-row gap-2">
                <Figure value={formatNumber(balance.earned ?? 0)} label={t("sparks.earned")} />
                <Figure value={formatNumber(balance.spent ?? 0)} label={t("sparks.spent")} />
                <Figure
                  value={t("sparks.amount", { n: formatNumber(balance.waiting ?? 0) })}
                  label={t("sparks.waitingTotal")}
                />
              </View>
            </Card>
          }
          ListEmptyComponent={
            <StateView
              kind="empty"
              title={t("sparks.emptyTitle")}
              message={t("sparks.emptyBody")}
            />
          }
          renderItem={({ item }) => <EntryRow entry={item} />}
          onEndReached={() => {
            if (sparks.hasNextPage && !sparks.isFetchingNextPage) void sparks.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            sparks.isFetchingNextPage ? (
              <ActivityIndicator className="py-4" color={colors.primary} />
            ) : null
          }
        />
      )}
    </Screen>
  );
}
