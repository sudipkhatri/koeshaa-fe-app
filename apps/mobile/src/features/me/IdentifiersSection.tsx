import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Banner, Button, Card, Chip, Sheet, Text, TextField } from "@/components/ui";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useRemoveIdentifier, type SignInMethod } from "./api";
import { displayValue } from "./display";

export function IdentifiersSection({ identifiers }: { identifiers: readonly SignInMethod[] }) {
  const { t, formatClock } = useLocale();
  const toast = useToast();
  const remove = useRemoveIdentifier();
  const [asking, setAsking] = useState<SignInMethod | null>(null);
  const [password, setPassword] = useState("");
  const last = identifiers.length <= 1;

  const closeAsk = () => {
    setAsking(null);
    setPassword("");
    remove.reset();
  };

  return (
    <View className="mt-5">
      <Text variant="caption" className="mx-1 mb-2 font-ui-bold">
        {t("identifiers.title")}
      </Text>
      <Text muted className="mx-1 mb-3">
        {t("identifiers.intro")}
      </Text>
      <View className="gap-3">
        {identifiers.map((item) => (
          <Card key={item.id} className="gap-2">
            <View className="flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="font-ui-bold" selectable>
                  {displayValue(item)}
                </Text>
                <Text variant="caption">{t(`identifiers.kind.${item.kind}`)}</Text>
              </View>
              {item.verified ? (
                <Chip
                  variant="tiny"
                  label={t("identifiers.verified")}
                  tone="success"
                  icon="check"
                />
              ) : (
                <Chip variant="tiny" label={t("identifiers.unverified")} tone="neutral" />
              )}
            </View>
            <View className="flex-row gap-2">
              {item.kind === "phone" || item.kind === "email" ? (
                <Button
                  title={t("identifiers.replace")}
                  variant="ghost"
                  className="flex-1"
                  onPress={() =>
                    router.push({ pathname: "/me/add-identifier", params: { replace: item.id } })
                  }
                  accessibilityLabel={t("identifiers.replaceNamed", { value: displayValue(item) })}
                />
              ) : null}
              <Button
                title={last ? t("identifiers.lastOne") : t("identifiers.remove")}
                variant="ghost"
                className="flex-1"
                disabled={last}
                onPress={() => setAsking(item)}
                accessibilityLabel={
                  last
                    ? t("identifiers.lastOne")
                    : t("identifiers.removeNamed", { value: displayValue(item) })
                }
              />
            </View>
          </Card>
        ))}
        <Button
          title={t("identifiers.add")}
          variant="secondary"
          icon="plus"
          onPress={() => router.push("/me/add-identifier")}
        />
      </View>

      <Sheet
        visible={asking !== null}
        onClose={closeAsk}
        title={asking ? t("identifiers.removeTitle", { value: displayValue(asking) }) : undefined}
      >
        <Text muted>{t("identifiers.removeBody")}</Text>
        <TextField
          label={t("password.currentLabel")}
          secureTextEntry
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            remove.reset();
          }}
          autoComplete="current-password"
        />
        {remove.error ? (
          <Banner tone="danger">{errorMessage(remove.error, t, formatClock)}</Banner>
        ) : null}
        <Button
          title={
            isNetworkError(remove.error) ? t("common.noConnection") : t("identifiers.removeConfirm")
          }
          variant="danger"
          loading={remove.isPending}
          onPress={() => {
            if (!asking || !password) return;
            remove.mutate(
              { id: asking.id, currentPassword: password },
              {
                onSuccess: () => {
                  toast(t("identifiers.removedToast"));
                  closeAsk();
                },
              },
            );
          }}
        />
        <Button title={t("common.dismiss")} variant="ghost" onPress={closeAsk} />
      </Sheet>
    </View>
  );
}
