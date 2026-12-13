import { useState } from "react";
import { ScrollView, TextInput, View } from "react-native";

import { Card, Icon, LinkButton, ListRow, Screen, StateView, Text } from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { cx } from "@/components/ui/cx";
import { StatusBadge } from "@/features/learn/components/StatusBadge";
import { useSearch } from "@/features/learn/study-reads-api";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

/** Live search once a learner `course_id` is available. */
export function LiveSearchScreen({ courseId }: { courseId: string }) {
  const { t, formatNumber } = useLocale();
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");
  const typed = query.trim().length >= 2;
  const search = useSearch(query, courseId, true);

  return (
    <Screen edges={["top"]}>
      <View
        className={cx(
          "min-h-search flex-row items-center gap-2 rounded-card border-2 bg-surface px-4",
          focused ? "border-primary" : "border-transparent",
        )}
        style={cardShadow[scheme]}
      >
        <Icon name="search" size={22} color={colors.textMuted} />
        <TextInput
          accessibilityLabel={t("search.label")}
          value={query}
          onChangeText={setQuery}
          placeholder={t("search.placeholder")}
          placeholderTextColor={colors.textMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          className="h-14 flex-1 font-ui text-button text-text"
        />
      </View>
      <ScrollView
        className="mt-4"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="pb-6"
      >
        {!typed ? (
          <Text muted>{t("search.typeToSearch")}</Text>
        ) : search.isPending ? (
          <StateView kind="loading" />
        ) : search.isError ? (
          <StateView kind="error" onRetry={() => void search.refetch()} />
        ) : !search.data || search.data.results.length === 0 ? (
          <StateView kind="empty" title={t("search.emptyTitle")} message={t("search.emptyBody")} />
        ) : (
          <View accessibilityLiveRegion="polite" className="gap-2">
            {search.data.corrected_to ? (
              <Card className="flex-row flex-wrap items-center gap-2">
                <Text muted>{t("search.didYouMean")}</Text>
                <LinkButton
                  title={`'${search.data.corrected_to}'?`}
                  accessibilityLabel={`${t("search.didYouMean")} ${search.data.corrected_to}`}
                  onPress={() => setQuery(search.data?.corrected_to ?? "")}
                  className="px-0"
                />
              </Card>
            ) : null}
            <Text variant="caption" muted>
              {t("search.resultCount", { n: formatNumber(search.data.results.length) })}
            </Text>
            {search.data.results.map((hit) => (
              <ListRow
                key={`${hit.kind}-${hit.ref_id}`}
                title={hit.title}
                subtitle={hit.chapter_title ?? hit.snippet}
                badge={
                  hit.in_free_slice ? (
                    <StatusBadge status="free" />
                  ) : (
                    <StatusBadge status="locked" />
                  )
                }
              />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
