import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui";
import { useLocale } from "@/lib/locale";
import {
  useGuessFirstShown,
  useRevealDailySet,
  useSetTomorrowIdea,
} from "@/features/learn/practice-writes-api";
import { choiceList } from "@/features/play/question";
import type { components } from "@keoshaa/api-client";

import { FirstMinuteQuestion } from "./FirstMinuteQuestion";

type DailySet = components["schemas"]["DailySetRead"];
type FirstMinute = components["schemas"]["FirstMinuteRead"];

/**
 * Reveal, a playable first-minute question, and tomorrow’s idea.
 * Building or answering today’s set still waits on question fields the API does not send.
 */
export function TodayPracticeActions({
  set,
  firstMinute,
}: {
  set: DailySet | null | undefined;
  firstMinute: FirstMinute | null | undefined;
}) {
  const { t } = useLocale();
  const reveal = useRevealDailySet();
  const guess = useGuessFirstShown();
  const tomorrow = useSetTomorrowIdea();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const firstItem = firstMinute?.items[0];
  const firstPlayable = firstItem ? choiceList(firstItem.options) !== null : false;
  const tomorrowIdea = set?.cards[0]?.idea_id;

  async function run(action: () => Promise<unknown>, ok: string) {
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(ok);
    } catch {
      setError(t("home.practiceActionFailed"));
    }
  }

  if (!set && !firstItem) return null;

  return (
    <View className="mt-2 gap-2">
      {set ? (
        <Pressable
          accessibilityRole="button"
          disabled={reveal.isPending}
          onPress={() => void run(() => reveal.mutateAsync(set.id), t("home.revealDone"))}
          className="min-h-11 justify-center rounded-tile bg-on-subject/20 px-3"
        >
          <Text variant="caption" className="font-ui-semibold text-on-subject">
            {t("home.revealAnswers")}
          </Text>
        </Pressable>
      ) : null}
      {firstItem ? <FirstMinuteQuestion item={firstItem} /> : null}
      {firstItem && !firstPlayable ? (
        <Pressable
          accessibilityRole="button"
          disabled={guess.isPending}
          onPress={() =>
            void run(() => guess.mutateAsync(firstItem.idea_id), t("home.guessFirstDone"))
          }
          className="min-h-11 justify-center rounded-tile bg-on-subject/20 px-3"
        >
          <Text variant="caption" className="font-ui-semibold text-on-subject">
            {t("home.markFirstMinuteSeen")}
          </Text>
        </Pressable>
      ) : null}
      {set && tomorrowIdea ? (
        <Pressable
          accessibilityRole="button"
          disabled={tomorrow.isPending}
          onPress={() =>
            void run(
              () => tomorrow.mutateAsync({ setId: set.id, ideaId: tomorrowIdea }),
              t("home.tomorrowSaved"),
            )
          }
          className="min-h-11 justify-center rounded-tile bg-on-subject/20 px-3"
        >
          <Text variant="caption" className="font-ui-semibold text-on-subject">
            {t("home.saveTomorrowIdea")}
          </Text>
        </Pressable>
      ) : null}
      {message ? (
        <Text variant="caption" className="text-on-subject opacity-80">
          {message}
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
