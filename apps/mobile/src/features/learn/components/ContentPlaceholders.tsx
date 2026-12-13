import { View } from "react-native";

import { GradientFill, Icon, Skeleton, Text } from "@/components/ui";
import { cardShadow } from "@/components/ui/Card";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

const QUESTIONS = 5;

export function VideoPlaceholder({ label }: { label: string }) {
  const { colors, scheme } = useTheme();
  const { formatClock } = useLocale();
  return (
    <View
      className="mb-4 mt-2 aspect-video items-center justify-center overflow-hidden rounded-card"
      style={cardShadow[scheme]}
    >
      <GradientFill from={colors.videoFrom} to={colors.videoTo} direction="diagonal" />
      <View
        accessible
        accessibilityLabel={label}
        className="h-play w-play items-center justify-center rounded-full bg-on-subject"
      >
        <Icon name="play" size={30} color={colors.primaryPressed} />
      </View>
      <View className="absolute bottom-3 left-4 right-4 flex-row items-center gap-2">
        <Text className="text-micro font-ui-semibold text-on-subject">{formatClock(72)}</Text>
        <View className="h-1.5 flex-1 overflow-hidden rounded-full">
          <View className="absolute inset-0 bg-on-subject opacity-30" />
          <View className="h-full rounded-full bg-reward" style={{ width: "30%" }} />
        </View>
        <Text className="text-micro font-ui-semibold text-on-subject">{formatClock(240)}</Text>
      </View>
    </View>
  );
}

export function NotesPlaceholder() {
  const { scheme } = useTheme();
  return (
    <View className="mb-4 mt-2 rounded-card bg-surface px-4 py-5" style={cardShadow[scheme]}>
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="mt-4 h-3.5" />
      <Skeleton className="mt-2.5 h-3.5 w-11/12" />
      <Skeleton className="mt-2.5 h-3.5 w-4/5" />
      <Skeleton className="mt-4 h-24" />
    </View>
  );
}

export function PracticePlaceholder() {
  const { t, formatNumber } = useLocale();
  const { scheme } = useTheme();
  return (
    <View className="mb-4 mt-2 rounded-card bg-surface px-4 py-5" style={cardShadow[scheme]}>
      <View className="min-h-8 flex-row items-center self-start rounded-full bg-grape-tint px-3">
        <Text variant="caption" className="font-ui-bold text-on-grape-tint">
          {t("learn.questionOf", { n: formatNumber(1), total: formatNumber(QUESTIONS) })}
        </Text>
      </View>
      <Skeleton className="mt-4 h-4 w-11/12" />
      {[1, 2, 3].map((n) => (
        <View key={n} className="mt-2 h-12 justify-center rounded-tile border-2 border-border px-3">
          <Skeleton className="h-3 w-1/2" />
        </View>
      ))}
    </View>
  );
}
