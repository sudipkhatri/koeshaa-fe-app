import { zodResolver } from "@hookform/resolvers/zod";
import type { MessageKey } from "@keoshaa/i18n";
import { router } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Banner, Button, Header, LinkButton, Screen, Text, TextField } from "@/components/ui";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";

import { useDisableMfa } from "./api";
import { mfaDisableSchema, type MfaDisableValues } from "./schemas";

export function DisableMfaScreen() {
  const { t, formatClock } = useLocale();
  const disable = useDisableMfa();
  const form = useForm<MfaDisableValues>({
    resolver: zodResolver(mfaDisableSchema),
    defaultValues: { method: "password", secret: "" },
  });
  const method = useWatch({ control: form.control, name: "method" });

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <Button
          title={
            isNetworkError(disable.error) ? t("common.noConnection") : t("security.mfaDisable")
          }
          size="lg"
          loading={disable.isPending}
          onPress={form.handleSubmit((values) => {
            disable.mutate(
              values.method === "code"
                ? { code: values.secret.trim(), password: null }
                : { password: values.secret, code: null },
              { onSuccess: () => router.back() },
            );
          })}
        />
      }
    >
      <Header title={t("security.mfaDisableTitle")} />
      <Text muted className="mb-3 mt-2">
        {t("security.mfaDisableBody")}
      </Text>
      <Controller
        control={form.control}
        name="secret"
        render={({ field, fieldState }) => (
          <TextField
            label={method === "code" ? t("auth.totpTitle") : t("password.currentLabel")}
            value={field.value}
            onChangeText={(text) => {
              field.onChange(method === "code" ? text.replace(/\s/g, "").slice(0, 32) : text);
              disable.reset();
            }}
            secureTextEntry={method === "password"}
            keyboardType={method === "code" ? "default" : "default"}
            autoComplete={method === "code" ? "one-time-code" : "password"}
            error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
          />
        )}
      />
      <LinkButton
        title={t(method === "code" ? "security.mfaUsePassword" : "security.mfaUseCode")}
        className="mt-4 self-center"
        onPress={() => {
          form.setValue("method", method === "code" ? "password" : "code");
          form.setValue("secret", "");
          form.clearErrors();
          disable.reset();
        }}
      />
      {disable.error ? (
        <Banner tone="danger" className="mt-3">
          {errorMessage(disable.error, t, formatClock)}
        </Banner>
      ) : null}
    </Screen>
  );
}
