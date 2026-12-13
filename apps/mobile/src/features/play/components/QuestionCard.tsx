import { Pressable, View } from "react-native";

import { Card, Icon, Text } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import type { PlayableQuestion } from "../question";

export function QuestionCard({
  question,
  selected,
  onToggle,
}: {
  question: PlayableQuestion;
  selected: readonly number[];
  onToggle: (index: number) => void;
}) {
  const { t } = useLocale();
  const { colors } = useTheme();
  const role = question.multiple ? "checkbox" : "radio";

  return (
    <Card>
      <Text variant="title" accessibilityRole="header">
        {question.stem}
      </Text>
      {question.multiple ? (
        <Text variant="caption" muted className="mt-1">
          {t("play.chooseAll")}
        </Text>
      ) : null}
      <View className="mt-4 gap-2" accessibilityRole={question.multiple ? undefined : "radiogroup"}>
        {question.choices.map((choice, index) => {
          const on = selected.includes(index);
          return (
            <Pressable
              key={`${index}-${choice}`}
              accessibilityRole={role}
              accessibilityState={{ checked: on }}
              onPress={() => onToggle(index)}
              className={cx(
                "min-h-14 flex-row items-center gap-3 rounded-lg border-2 px-4 py-3",
                on ? "border-primary bg-primary-tint" : "border-border bg-surface",
              )}
            >
              <View
                className={cx(
                  "h-6 w-6 items-center justify-center border-2",
                  question.multiple ? "rounded-md" : "rounded-full",
                  on ? "border-primary bg-primary" : "border-border",
                )}
              >
                {on ? <Icon name="check" size={14} color={colors.onPrimary} /> : null}
              </View>
              <Text className="flex-1">{choice}</Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
