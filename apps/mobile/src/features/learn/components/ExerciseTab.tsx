import { View } from "react-native";

import { Card, StateView, Text, useQueryStateKind } from "@/components/ui";
import { useLocale } from "@/lib/locale";

import { useChapterExercise } from "../study-reads-api";

/** Book exercise for a chapter: stem + model answer in book order. */
export function ExerciseTab({ chapterId }: { chapterId: string }) {
  const { t, formatNumber } = useLocale();
  const exercise = useChapterExercise(chapterId);
  const kind = useQueryStateKind({ ...exercise, hasData: Boolean(exercise.data) });

  if (!exercise.data) {
    return <StateView kind={kind ?? "loading"} onRetry={() => void exercise.refetch()} />;
  }

  const items = exercise.data.items;
  if (items.length === 0) {
    return (
      <StateView
        kind="empty"
        title={t("learn.exerciseEmptyTitle")}
        message={t("learn.exerciseEmptyBody")}
      />
    );
  }

  return (
    <View className="gap-3">
      <Text variant="caption" muted>
        {t("learn.exerciseCount", { n: formatNumber(items.length) })}
      </Text>
      {items.map((item) => (
        <Card key={`${item.position}-${item.question_id}`}>
          <Text variant="caption" className="font-ui-bold">
            {t("learn.exerciseItem", {
              book: item.book_number,
              n: formatNumber(item.position),
            })}
          </Text>
          <Text className="mt-2">{item.stem}</Text>
          <Text variant="caption" muted className="mt-3 font-ui-semibold">
            {t("learn.exerciseAnswer")}
          </Text>
          <Text variant="caption" className="mt-1">
            {item.model_answer}
          </Text>
        </Card>
      ))}
      <Text variant="caption" muted>
        {t("learn.exerciseSubmitLater")}
      </Text>
    </View>
  );
}
