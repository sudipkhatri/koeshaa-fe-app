import { View } from "react-native";

import { Banner, Button, Group, GroupRow, Text } from "@/components/ui";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useDashboardLayout, useResetDashboardLayout } from "@/features/learn/study-reads-api";

const HOME_DASHBOARD = "home";

/** Loads and can reset the saved Home layout. Saving a new one waits for a widget list. */
export function HomeDashboardLayout() {
  const { t } = useLocale();
  const toast = useToast();
  const layout = useDashboardLayout(HOME_DASHBOARD);
  const reset = useResetDashboardLayout(HOME_DASHBOARD);

  const saveLater = (
    <Text variant="caption" muted className="mt-2">
      {t("settings.dashboardSaveLater")}
    </Text>
  );

  if (layout.isPending) {
    return (
      <View className="mt-4">
        <Text variant="caption" muted>
          {t("settings.dashboardLoading")}
        </Text>
        {saveLater}
      </View>
    );
  }

  if (layout.isError) {
    return (
      <View className="mt-4">
        <Banner tone="danger">
          <Text>{t("settings.dashboardFailed")}</Text>
          <Button
            title={t("ui.retry")}
            variant="ghost"
            onPress={() => void layout.refetch()}
            className="mt-2 self-start"
          />
        </Banner>
        {saveLater}
      </View>
    );
  }

  const saved = layout.data;
  return (
    <View className="mt-4">
      <Group>
        <GroupRow
          first
          title={t("settings.dashboardTitle")}
          subtitle={
            saved
              ? t("settings.dashboardSaved", { n: String(saved.widgets.length) })
              : t("settings.dashboardDefault")
          }
          trailing={
            saved ? (
              <Button
                title={t("settings.dashboardReset")}
                variant="ghost"
                loading={reset.isPending}
                disabled={reset.isPending}
                onPress={() =>
                  reset.mutate(undefined, {
                    onSuccess: () => toast(t("settings.dashboardResetDone")),
                    onError: () => toast(t("settings.dashboardResetFailed")),
                  })
                }
              />
            ) : undefined
          }
        />
      </Group>
      {saveLater}
    </View>
  );
}
