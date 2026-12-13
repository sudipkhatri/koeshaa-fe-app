import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icon, SubjectTile } from "@/components/ui";
import { localized } from "@/features/learn/locale";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import type { HomeSubjectView } from "../home-subjects";

export function HomeSubjectCard({
  subject,
  onToggleStar,
}: {
  subject: HomeSubjectView;
  onToggleStar: () => void;
}) {
  const { t, locale, formatNumber } = useLocale();
  const { colors } = useTheme();
  const name = localized(subject.name, locale);
  const { routeId } = subject;

  return (
    <View className="relative">
      <SubjectTile
        subject={subject.art}
        title={name}
        subtitle={t("home.ideasLearnt", {
          learnt: formatNumber(subject.ideasLearnt),
          total: formatNumber(subject.ideasTotal),
        })}
        progress={subject.percentLearnt}
        progressLabel={t("common.percent", { n: formatNumber(subject.percentLearnt) })}
        compact
        onPress={
          routeId
            ? () => router.push({ pathname: "/learn/subject/[id]", params: { id: routeId } })
            : undefined
        }
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t("home.starSubject", { name })}
        accessibilityState={{ checked: subject.starred }}
        onPress={onToggleStar}
        className="absolute right-1 top-1 h-12 w-12 items-center justify-center rounded-full active:scale-90"
      >
        <Icon name={subject.starred ? "starFilled" : "star"} size={22} color={colors.onSubject} />
      </Pressable>
    </View>
  );
}
