import { zodResolver } from "@hookform/resolvers/zod";
import type { MessageKey } from "@keoshaa/i18n";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Banner, Button, Header, Screen, Text, TextField } from "@/components/ui";
import { BackupCodes } from "@/features/onboarding/components/BackupCodes";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";

import { useMintRecoveryCodes } from "./api";
import { mintBackupSchema, type MintBackupValues } from "./schemas";

export function BackupCodesScreen() {
  const { t, formatClock } = useLocale();
  const mint = useMintRecoveryCodes();
  const [codes, setCodes] = useState<string[] | null>(null);
  const form = useForm<MintBackupValues>({
    resolver: zodResolver(mintBackupSchema),
    defaultValues: { code: "" },
  });

  if (codes) {
    return <BackupCodes codes={codes} onSaved={() => router.back()} />;
  }

  const submit = form.handleSubmit((values) => {
    mint.mutate(values.code, {
      onSuccess: (next) => setCodes(next),
    });
  });

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <Button
          title={isNetworkError(mint.error) ? t("common.noConnection") : t("security.makeCodes")}
          size="lg"
          loading={mint.isPending}
          onPress={submit}
        />
      }
    >
      <Header title={t("security.backupSection")} />
      <Text muted className="mb-3 mt-2">
        {t("security.mintBody")}
      </Text>
      <Controller
        control={form.control}
        name="code"
        render={({ field, fieldState }) => (
          <TextField
            label={t("auth.totpTitle")}
            value={field.value}
            onChangeText={(text) => {
              field.onChange(text.replace(/\D/g, "").slice(0, 6));
              mint.reset();
            }}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
          />
        )}
      />
      {mint.error ? (
        <Banner tone="danger" className="mt-3">
          {errorMessage(mint.error, t, formatClock)}
        </Banner>
      ) : null}
    </Screen>
  );
}
