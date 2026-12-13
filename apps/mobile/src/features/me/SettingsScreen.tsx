import type { Locale, MessageKey } from "@keoshaa/i18n";
import { View } from "react-native";

import { Banner, Group, GroupRow, Header, Screen, Segmented, Text, Toggle } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { themePreferences } from "@/lib/preferences";
import type { ThemePreference } from "@/lib/preferences";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";

import { useProfile } from "./api";
import { HomeDashboardLayout } from "./HomeDashboardLayout";
import { NotificationPrefs } from "./NotificationPrefs";
import { useSaveDataSaver, useSaveLocale } from "./settings-api";

const themeLabel: Record<ThemePreference, MessageKey> = {
  system: "settings.themeSystem",
  light: "settings.themeLight",
  dark: "settings.themeDark",
};

export function SettingsScreen() {
  const { t, locale, setLocale, formatClock } = useLocale();
  const { preference, setPreference } = useTheme();
  const toast = useToast();
  const profile = useProfile();
  const saveLocale = useSaveLocale();
  const dataSaver = useSaveDataSaver();

  const changeLocale = (next: Locale) => {
    setLocale(next);
    saveLocale.mutate(next, { onError: () => toast(t("settings.languageNotSaved")) });
  };

  return (
    <Screen scroll edges={["top"]}>
      <Header title={t("me.settings")} />
      <View className="mt-2 gap-2">
        <Text className="mt-2 font-ui-semibold">{t("settings.language")}</Text>
        <Segmented<Locale>
          label={t("settings.language")}
          value={locale}
          onChange={changeLocale}
          options={[
            { value: "en", label: t("prefs.english") },
            { value: "ne", label: t("prefs.nepali") },
          ]}
        />
        <Text variant="caption">{t("settings.languageNote")}</Text>

        <Text className="mt-4 font-ui-semibold">{t("settings.theme")}</Text>
        <Segmented<ThemePreference>
          label={t("settings.theme")}
          value={preference}
          onChange={setPreference}
          options={themePreferences.map((value) => ({ value, label: t(themeLabel[value]) }))}
        />

        {profile.data ? (
          <View className="mt-4">
            <Group>
              <GroupRow
                first
                title={t("settings.dataSaver")}
                subtitle={t("settings.dataSaverBody")}
                trailing={
                  <Toggle
                    accessibilityLabel={t("settings.dataSaver")}
                    value={profile.data.dataSaver}
                    onValueChange={(value) => dataSaver.mutate(value)}
                  />
                }
              />
            </Group>
          </View>
        ) : null}
        {dataSaver.error ? (
          <Banner tone="danger">
            {t("settings.dataSaverNotSaved", {
              reason: errorMessage(dataSaver.error, t, formatClock),
            })}
          </Banner>
        ) : null}

        {profile.data?.role === "student" ? <HomeDashboardLayout /> : null}

        <View className="mt-4">
          <NotificationPrefs />
        </View>
      </View>
    </Screen>
  );
}
