import { View } from "react-native";

import { Banner, Button, Group, GroupRow, Text } from "@/components/ui";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useDashboardLayout, useResetDashboardLayout } from "@/features/learn/study-reads-api";

const HOME_DASHBOARD = "home";

/** Loads and can reset the saved Home dashboard layout (`GET` / `DELETE …/dashboard-layout`). */
export function HomeDashboardLayout() {
  const { t } = useLocale();
  const toast = useToast();
  const layout = useDashboardLayout(HOME_DASHBOARD);
  const reset = useResetDashboardLayout(HOME_DASHBOARD);

  if (layout.isPending) {
    return (
      <Text variant="caption" muted className="mt-4">
        {t("settings.dashboardLoading")}
      </Text>
    );
  }

  if (layout.isError) {
    return (
      <Banner tone="danger" className="mt-4">
        <Text>{t("settings.dashboardFailed")}</Text>
        <Button
          title={t("ui.retry")}
          variant="ghost"
          onPress={() => void layout.refetch()}
          className="mt-2 self-start"
        />
      </Banner>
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
    </View>
  );
}
