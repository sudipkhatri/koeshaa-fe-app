import { router } from "expo-router";
import { useRef } from "react";
import { View } from "react-native";

import { Button, Card, Text } from "@/components/ui";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { PROMPT_COPY } from "../prompt-copy";
import { useDismissNewYear, useDismissPrompt, type HomePrompt } from "../prompts-api";

/** One Home nudge from the server list (M-Prompt). Dismiss is remembered on the account. */
export function PromptNudge({ prompt }: { prompt: HomePrompt }) {
  const { t, formatClock } = useLocale();
  const toast = useToast();
  const dismiss = useDismissPrompt();
  const dismissYear = useDismissNewYear();
  const inFlight = useRef(false);
  const copy = PROMPT_COPY[prompt.prompt];
  const pending = dismiss.isPending || dismissYear.isPending;
  const failure = dismiss.error ?? dismissYear.error;

  const failToast = (error: unknown) => toast(errorMessage(error, t, formatClock));

  const begin = () => {
    if (inFlight.current || dismiss.isPending || dismissYear.isPending) return false;
    inFlight.current = true;
    return true;
  };

  const end = () => {
    inFlight.current = false;
  };

  const onNotYet = () => {
    if (!begin()) return;
    if (prompt.prompt === "new_year") {
      dismissYear.mutate(
        { academicYearId: prompt.academicYearId, reason: "later" },
        { onError: failToast, onSettled: end },
      );
      return;
    }
    dismiss.mutate(prompt.prompt, { onError: failToast, onSettled: end });
  };

  const onAction = () => {
    const action = copy.actionKind;
    if (action.kind === "route") {
      router.push(action.href);
      return;
    }
    if (!begin()) return;
    dismiss.mutate(prompt.prompt, { onError: failToast, onSettled: end });
  };

  return (
    <Card className="mb-4 gap-3" accessibilityRole="summary">
      <Text variant="section" accessibilityRole="header">
        {t(copy.title, { year: prompt.academicYearLabel })}
      </Text>
      <Text muted>{t(copy.body, { year: prompt.academicYearLabel })}</Text>
      <Text variant="caption" muted>
        {t("prompts.dismissNote")}
      </Text>
      {failure ? (
        <Text className="text-on-danger-tint" accessibilityRole="alert">
          {errorMessage(failure, t, formatClock)}
        </Text>
      ) : null}
      <View className="gap-2">
        <Button
          title={t(copy.action, { year: prompt.academicYearLabel })}
          disabled={pending}
          onPress={onAction}
        />
        <Button
          title={isNetworkError(failure) ? t("common.noConnection") : t("prompts.notYet")}
          variant="ghost"
          loading={pending}
          disabled={pending}
          onPress={onNotYet}
        />
      </View>
    </Card>
  );
}
