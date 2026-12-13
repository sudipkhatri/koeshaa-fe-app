import type { MessageKey } from "@keoshaa/i18n";
import { useState } from "react";
import { ActivityIndicator, SectionList, View } from "react-native";

import { Header, Screen, StateView, Text, useQueryStateKind } from "@/components/ui";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";

import { useRemoveFromRevise, useRevise } from "./api";
import { ReviseItemRow } from "./components/ReviseItemRow";
import { ReviseTypeChips } from "./components/ReviseTypeChips";
import {
  reviseItemKey,
  reviseTypeCounts,
  toReviseSections,
  type ReviseSectionKey,
  type ReviseType,
} from "./revise-items";
import { useOpenReviseChapter } from "./use-open-revise-chapter";

const sectionTitle: Record<ReviseSectionKey, MessageKey> = {
  missed: "revise.missed",
  due: "revise.due",
  saved: "revise.saved",
};

export function ReviseScreen() {
  const { t } = useLocale();
  const { colors } = useTheme();
  const showToast = useToast();
  const [type, setType] = useState<ReviseType | null>(null);
  const allTypes = useRevise(null);
  const revise = useRevise(type);
  const openChapter = useOpenReviseChapter();
  const remove = useRemoveFromRevise({ onFailure: () => showToast(t("revise.removeFailed")) });
  const kind = useQueryStateKind({ ...revise, hasData: revise.data !== undefined });
  const sections = toReviseSections(revise.data?.pages ?? []);
  const counts = reviseTypeCounts(allTypes.data?.pages[0]);

  return (
    <Screen edges={["top"]} className="px-0">
      <View className="px-4">
        <Header title={t("revise.title")} />
      </View>
      {kind !== null ? (
        <View className="px-4">
          <StateView kind={kind} onRetry={() => void revise.refetch()} />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={reviseItemKey}
          stickySectionHeadersEnabled={false}
          contentContainerClassName="gap-2.5 px-4 pb-8"
          ListHeaderComponent={
            <View className="gap-4 pb-2">
              <Text muted variant="small">
                {t("revise.intro")}
              </Text>
              {counts.length > 0 ? (
                <ReviseTypeChips counts={counts} selected={type} onSelect={setType} />
              ) : null}
            </View>
          }
          renderSectionHeader={({ section }) => (
            <Text variant="section" accessibilityRole="header" className="pt-3">
              {t(sectionTitle[section.key])}
            </Text>
          )}
          renderSectionFooter={({ section }) =>
            section.truncated ? (
              <Text variant="caption" muted>
                {t("revise.moreLater")}
              </Text>
            ) : null
          }
          renderItem={({ item }) => (
            <ReviseItemRow
              item={item}
              onOpen={item.chapter_id ? () => void openChapter(item) : undefined}
              onRemove={() => remove.mutate(item)}
            />
          )}
          ListEmptyComponent={
            type ? (
              <StateView kind="empty" message={t("revise.emptyType")} />
            ) : (
              <StateView
                kind="empty"
                title={t("revise.emptyTitle")}
                message={t("revise.emptyBody")}
              />
            )
          }
          onEndReached={() => {
            if (revise.hasNextPage && !revise.isFetchingNextPage) void revise.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            revise.isFetchingNextPage ? (
              <ActivityIndicator className="py-4" color={colors.primary} />
            ) : null
          }
        />
      )}
    </Screen>
  );
}
