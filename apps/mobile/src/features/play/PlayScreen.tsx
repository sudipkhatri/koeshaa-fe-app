import { router } from "expo-router";
import { View } from "react-native";

import {
  Button,
  Card,
  Header,
  Icon,
  Screen,
  StateView,
  Text,
  useQueryStateKind,
} from "@/components/ui";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useDemoQuestions } from "./api";

export function PlayScreen() {
  const { t, formatNumber } = useLocale();
  const { colors } = useTheme();
  const demo = useDemoQuestions();
  const kind = useQueryStateKind({ ...demo, hasData: demo.data !== undefined });
  const count = demo.data?.length ?? 0;

  return (
    <Screen scroll edges={["top"]}>
      <Header title={t("play.title")} back={false} />
      {!demo.data ? (
        <StateView kind={kind ?? "loading"} onRetry={() => void demo.refetch()} />
      ) : count === 0 ? (
        <StateView kind="empty" title={t("play.soonTitle")} message={t("play.soonBody")} />
      ) : (
        <Card>
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-reward-tint">
              <Icon name="play" color={colors.reward} />
            </View>
            <View className="flex-1">
              <Text variant="title">{t("play.demoTitle")}</Text>
              <Text muted variant="small">
                {t("play.demoBody", { n: formatNumber(count) })}
              </Text>
            </View>
          </View>
          <Button
            title={t("play.tryDemo")}
            size="lg"
            className="mt-4"
            onPress={() => router.push("/play/demo")}
          />
        </Card>
      )}
    </Screen>
  );
}
