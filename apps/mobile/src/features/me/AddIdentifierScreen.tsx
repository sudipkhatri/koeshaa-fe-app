import { zodResolver } from "@hookform/resolvers/zod";
import { detectIdentifier } from "@keoshaa/core";
import type { MessageKey } from "@keoshaa/i18n";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { View } from "react-native";

import { Banner, Button, Header, Screen, Text, TextField } from "@/components/ui";
import { CodeInput } from "@/features/onboarding/components/CodeInput";
import { useCountdownUntil } from "@/features/onboarding/useCountdown";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useAddIdentifier, useProfile, useSendIdentifierCode } from "./api";
import { displayValue } from "./display";
import { addIdentifierSchema, type AddIdentifierValues } from "./schemas";

const RESEND_SECONDS = 60;

type Step = "contact" | "code";

export function AddIdentifierScreen() {
  const { t, formatClock } = useLocale();
  const toast = useToast();
  const raw = useLocalSearchParams();
  const replacing = useProfile().data?.identifiers.find((item) => item.id === raw.replace);
  const sendCode = useSendIdentifierCode();
  const add = useAddIdentifier();
  const [step, setStep] = useState<Step>("contact");
  const [resendUntil, setResendUntil] = useState(0);
  const left = useCountdownUntil(resendUntil);
  const form = useForm<AddIdentifierValues>({
    resolver: zodResolver(addIdentifierSchema),
    defaultValues: { identifier: "", code: "", currentPassword: "" },
  });
  const identifier = useWatch({ control: form.control, name: "identifier" });
  const kind = detectIdentifier(identifier);

  const send = () => {
    sendCode.reset();
    const value = form.getValues("identifier");
    const parsed = detectIdentifier(value);
    if (parsed !== "phone" && parsed !== "email") {
      form.setError("identifier", { message: "identifiers.phoneOrEmail" });
      return;
    }
    sendCode.mutate(value, {
      onSuccess: () => {
        setResendUntil(Date.now() + RESEND_SECONDS * 1000);
        setStep("code");
      },
    });
  };

  const confirm = form.handleSubmit((values) => {
    add.mutate(replacing ? { ...values, replaceId: replacing.id } : values, {
      onSuccess: () => {
        toast(t(replacing ? "identifiers.replacedToast" : "identifiers.addedToast"));
        router.back();
      },
    });
  });

  const failure = sendCode.error ?? add.error;

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        step === "contact" ? (
          <Button
            title={
              isNetworkError(sendCode.error) ? t("common.noConnection") : t("identifiers.sendCode")
            }
            size="lg"
            loading={sendCode.isPending}
            onPress={send}
          />
        ) : (
          <Button
            title={
              isNetworkError(add.error)
                ? t("common.noConnection")
                : t(replacing ? "identifiers.confirmReplace" : "identifiers.confirmAdd")
            }
            size="lg"
            loading={add.isPending}
            onPress={confirm}
          />
        )
      }
    >
      <Header
        title={
          replacing
            ? t("identifiers.replaceTitle", { value: displayValue(replacing) })
            : t("identifiers.addTitle")
        }
      />
      <Text muted className="mb-3 mt-2">
        {t(replacing ? "identifiers.replaceBody" : "identifiers.addBody")}
      </Text>

      {step === "contact" ? (
        <Controller
          control={form.control}
          name="identifier"
          render={({ field, fieldState }) => (
            <TextField
              label={t("identifiers.contactLabel")}
              value={field.value}
              onChangeText={(text) => {
                field.onChange(text);
                sendCode.reset();
              }}
              prefix={kind === "phone" ? "+977" : undefined}
              hint={
                kind === "phone"
                  ? t("auth.kindPhone")
                  : kind === "email"
                    ? t("auth.kindEmail")
                    : t("identifiers.phoneOrEmail")
              }
              autoComplete="username"
              error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
            />
          )}
        />
      ) : (
        <View className="gap-4">
          <Text>{t("code.sent", { to: sendCode.data?.sentTo ?? identifier })}</Text>
          <Controller
            control={form.control}
            name="code"
            render={({ field, fieldState }) => (
              <View>
                <CodeInput
                  value={field.value}
                  onChange={(text) => {
                    field.onChange(text);
                    add.reset();
                  }}
                />
                {fieldState.error ? (
                  <Text className="text-on-danger-tint">
                    {t(fieldState.error.message as MessageKey)}
                  </Text>
                ) : null}
              </View>
            )}
          />
          <Controller
            control={form.control}
            name="currentPassword"
            render={({ field, fieldState }) => (
              <TextField
                label={t("password.currentLabel")}
                secureTextEntry
                value={field.value}
                onChangeText={(text) => {
                  field.onChange(text);
                  add.reset();
                }}
                autoComplete="current-password"
                error={fieldState.error ? t(fieldState.error.message as MessageKey) : undefined}
              />
            )}
          />
          <Button
            title={left > 0 ? t("code.resendIn", { time: formatClock(left) }) : t("code.resend")}
            variant="ghost"
            disabled={left > 0 || sendCode.isPending}
            onPress={send}
          />
          <Button
            title={t("identifiers.changeContact")}
            variant="ghost"
            onPress={() => {
              setStep("contact");
              form.setValue("code", "");
              add.reset();
              sendCode.reset();
            }}
          />
        </View>
      )}

      {failure ? (
        <Banner tone="danger" className="mt-3">
          {errorMessage(failure, t, formatClock)}
        </Banner>
      ) : null}
    </Screen>
  );
}
