import { useState } from "react";
import { Pressable, View } from "react-native";

import type { components } from "@keoshaa/api-client";

import { Text } from "@/components/ui";
import { useGuessFirstShown } from "@/features/learn/practice-writes-api";
import { choiceList } from "@/features/play/question";
import { useLocale } from "@/lib/locale";

type FirstMinuteItem = components["schemas"]["FirstMinuteItem"];

/**
 * The first-minute item when the server sent a stem. A tap marks the idea seen.
 * `POST /me/answers` stays unused: there is no first-minute answer context.
 */
export function FirstMinuteQuestion({ item }: { item: FirstMinuteItem }) {
  const { t } = useLocale();
  const guess = useGuessFirstShown();
  const choices = choiceList(item.options);
  const [seen, setSeen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose() {
    setError(null);
    try {
      await guess.mutateAsync(item.idea_id);
      setSeen(true);
    } catch {
      setError(t("home.practiceActionFailed"));
    }
  }

  return (
    <View className="mt-2 gap-2">
      {choices ? (
        <>
          <Text variant="small" className="text-on-subject">
            {item.stem}
          </Text>
          {choices.map((choice, index) => (
            <Pressable
              key={`${index}:${choice}`}
              accessibilityRole="button"
              accessibilityLabel={t("home.firstMinuteChoice", { choice })}
              disabled={guess.isPending || seen}
              onPress={() => void choose()}
              className="min-h-11 justify-center rounded-tile bg-on-subject/20 px-3"
            >
              <Text variant="caption" className="font-ui-semibold text-on-subject">
                {choice}
              </Text>
            </Pressable>
          ))}
        </>
      ) : null}
      <Text variant="caption" className="text-on-subject opacity-80">
        {t("home.firstMinuteAnswerLater")}
      </Text>
      {seen ? (
        <Text variant="caption" className="text-on-subject opacity-80">
          {t("home.guessFirstDone")}
        </Text>
      ) : null}
      {error ? (
        <Text variant="caption" className="text-on-danger-tint">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
