import { router, type Href } from "expo-router";
import { View } from "react-native";

import { Banner, Button, Card, Group, GroupRow, Header, Screen, Text } from "@/components/ui";
import { MAX_DEVICES } from "@/features/session";
import { useLocale } from "@/lib/locale";

import { useDevices, useProfile } from "./api";

export function SecurityScreen() {
  const { t, formatNumber } = useLocale();
  const profile = useProfile();
  const devices = useDevices();
  const mfaEnabled = profile.data?.mfaEnabled ?? false;
  const deviceCount = devices.data?.length;

  return (
    <Screen scroll edges={["top"]}>
      <Header title={t("security.title")} />

      <Text variant="caption" className="mx-1 mb-2 mt-4 font-ui-bold">
        {t("security.passwordSection")}
      </Text>
      <Group>
        <GroupRow
          first
          icon="shield"
          iconTone="green"
          title={t("me.changePassword")}
          subtitle={t("password.changeIntro")}
          onPress={() => router.push("/me/password")}
        />
      </Group>

      <Text variant="caption" className="mx-1 mb-2 mt-5 font-ui-bold">
        {t("security.devicesSection")}
      </Text>
      <Text muted className="mx-1 mb-3">
        {t("security.devicesBody")}
      </Text>
      <Group>
        <GroupRow
          first
          icon="phone"
          iconTone="sky"
          title={t("me.devices")}
          subtitle={t("me.devicesInUse", {
            n: deviceCount !== undefined ? formatNumber(deviceCount) : "-",
            max: formatNumber(MAX_DEVICES),
          })}
          onPress={() => router.push("/me/devices")}
        />
      </Group>

      <Text variant="caption" className="mx-1 mb-2 mt-5 font-ui-bold">
        {t("security.authenticatorSection")}
      </Text>
      {mfaEnabled ? (
        <Card className="gap-3">
          <Text muted>{t("security.backupBody")}</Text>
          <Button title={t("security.makeCodes")} onPress={() => router.push("/me/backup-codes")} />
          {profile.data?.role !== "staff" ? (
            <Button
              title={t("security.mfaDisable")}
              variant="secondary"
              onPress={() => router.push("/me/disable-mfa" as Href)}
            />
          ) : null}
        </Card>
      ) : (
        <Card className="gap-3">
          <Text muted>{t("security.mfaOffBody")}</Text>
          <Button
            title={t("security.mfaStartSetup")}
            onPress={() => router.push("/me/setup-mfa" as Href)}
          />
          <Banner icon="info">{t("security.backupApiNote")}</Banner>
        </Card>
      )}

      <Text variant="caption" className="mx-1 mb-2 mt-5 font-ui-bold">
        {t("me.dangerZone")}
      </Text>
      <Group>
        <GroupRow
          first
          danger
          icon="trash"
          iconTone="danger"
          title={t("me.closeAccount")}
          subtitle={t("security.closeSub")}
          onPress={() => router.push("/me/close")}
        />
      </Group>

      <View className="h-8" />
    </Screen>
  );
}
