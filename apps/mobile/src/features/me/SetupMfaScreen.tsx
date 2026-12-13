import { zodResolver } from "@hookform/resolvers/zod";
import type { MessageKey } from "@keoshaa/i18n";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";

import { Banner, Button, Card, Header, Screen, Text, TextField } from "@/components/ui";
import { BackupCodes } from "@/features/onboarding/components/BackupCodes";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";

import { useEnableMfa, useSetupMfa } from "./api";
import {
  mintBackupSchema,
  mfaSetupPasswordSchema,
  type MintBackupValues,
  type MfaSetupPasswordValues,
} from "./schemas";

export function SetupMfaScreen() {
  const { t, formatClock } = useLocale();
  const setup = useSetupMfa();
  const enable = useEnableMfa();
  const [secret, setSecret] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);

  const passwordForm = useForm<MfaSetupPasswordValues>({
    resolver: zodResolver(mfaSetupPasswordSchema),
    defaultValues: { currentPassword: "" },
  });
  const codeForm = useForm<MintBackupValues>({
    resolver: zodResolver(mintBackupSchema),
    defaultValues: { code: "" },
  });

  if (codes) {
    return <BackupCodes codes={codes} onSaved={() => router.back()} />;
  }

  if (secret) {
    return (
      <Screen
        scroll
        edges={["top", "bottom"]}
        footer={
          <Button
            title={
              isNetworkError(enable.error) ? t("common.noConnection") : t("security.mfaEnable")
            }
            size="lg"
            loading={enable.isPending}
            onPress={codeForm.handleSubmit((values) => {
              enable.mutate(values.code, { onSuccess: (next) => setCodes(next) });
            })}
          />
        }
      >
        <Header title={t("security.mfaSetupTitle")} />
        <Text muted className="mb-3 mt-2">
          {t("security.mfaSetupBody")}
        </Text>
        <Card>
          <Text variant="caption">{t("auth.mfaSecret")}</Text>
          <Text selectable variant="section" className="mt-1">
            {secret}
          </Text>
          <Text variant="small" className="mt-2">
            {t("auth.mfaOnce")}
          </Text>
        </Card>
        <View className="mt-4">
          <Controller
            control={codeForm.control}
            name="code"
            render={({ field, fieldState }) => (
              <TextField
                label={t("auth.totpTitle")}
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text.replace(/\D/g, "").slice(0, 6));
                  enable.reset();
                }}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
              />
            )}
          />
        </View>
        {enable.error ? (
          <Banner tone="danger" className="mt-3">
            {errorMessage(enable.error, t, formatClock)}
          </Banner>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <Button
          title={
            isNetworkError(setup.error) ? t("common.noConnection") : t("security.mfaStartSetup")
          }
          size="lg"
          loading={setup.isPending}
          onPress={passwordForm.handleSubmit((values) => {
            setup.mutate(values.currentPassword, {
              onSuccess: (next) => setSecret(next.secret),
            });
          })}
        />
      }
    >
      <Header title={t("security.mfaSetupTitle")} />
      <Text muted className="mb-3 mt-2">
        {t("security.mfaOffBody")}
      </Text>
      <Controller
        control={passwordForm.control}
        name="currentPassword"
        render={({ field, fieldState }) => (
          <TextField
            label={t("password.currentLabel")}
            value={field.value}
            onChangeText={(text) => {
              field.onChange(text);
              setup.reset();
            }}
            secureTextEntry
            autoComplete="password"
            error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
          />
        )}
      />
      {setup.error ? (
        <Banner tone="danger" className="mt-3">
          {errorMessage(setup.error, t, formatClock)}
        </Banner>
      ) : null}
    </Screen>
  );
}
