import { Pressable, View } from "react-native";

import { Icon, Text } from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { formatDay } from "@/features/shared/format-day";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { reviseTypeLabel, type ReviseItem } from "../revise-items";

function useItemDetail(item: ReviseItem): string {
  const { t, locale } = useLocale();
  const type = t(reviseTypeLabel[item.type]);
  if (item.due_on)
    return `${type} · ${t("revise.dueOn", { date: formatDay(item.due_on, locale) })}`;
  if (item.saved_at) {
    return `${type} · ${t("revise.savedOn", { date: formatDay(item.saved_at, locale) })}`;
  }
  return type;
}

/** Opening and removing are sibling buttons so screen readers can reach both. */
export function ReviseItemRow({
  item,
  onOpen,
  onRemove,
}: {
  item: ReviseItem;
  onOpen?: () => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  const { colors, scheme } = useTheme();
  const detail = useItemDetail(item);
  return (
    <View
      className="min-h-16 flex-row items-center rounded-xl bg-surface pl-4"
      style={cardShadow[scheme]}
    >
      <Pressable
        accessibilityRole={onOpen ? "button" : undefined}
        accessibilityLabel={`${item.title}, ${detail}`}
        accessible
        disabled={!onOpen}
        onPress={onOpen}
        className="min-h-16 flex-1 justify-center py-2 active:opacity-70"
      >
        <Text className="font-ui-semibold">{item.title}</Text>
        <Text variant="small" muted>
          {detail}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("revise.remove", { title: item.title })}
        onPress={onRemove}
        className="h-12 w-12 items-center justify-center rounded-full active:scale-90"
      >
        <Icon name="x" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}
