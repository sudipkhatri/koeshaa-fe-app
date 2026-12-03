import { router } from "expo-router";
import { View } from "react-native";

import {
  Banner,
  Button,
  Card,
  Header,
  Icon,
  Screen,
  StateView,
  Text,
  useQueryStateKind,
} from "@/components/ui";
import { isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useDemoQuestions, useSaveDemoRun, type DemoRunResult } from "./api";
import { QuestionCard } from "./components/QuestionCard";
import type { PlayableQuestion } from "./question";
import { useDemoRun } from "./use-demo-run";

function ResultCard({
  result,
  questions,
  onAgain,
}: {
  result: DemoRunResult;
  questions: readonly PlayableQuestion[];
  onAgain: () => void;
}) {
  const { t, formatNumber } = useLocale();
  const { colors } = useTheme();
  const stems = new Map(questions.map((question) => [question.id, question.stem]));
  return (
    <View className="gap-3">
      <Card>
        <Text variant="title" accessibilityRole="header">
          {t("play.score", {
            score: formatNumber(result.score),
            total: formatNumber(result.total),
          })}
        </Text>
        <Text muted className="mt-1">
          {t("play.nothingCounted")}
        </Text>
      </Card>
      <Card>
        {result.results.map((row) => (
          <View
            key={row.question_id}
            className="flex-row items-start gap-3 border-b border-border py-2.5"
          >
            <Icon
              name={row.is_correct ? "check" : "x"}
              size={20}
              color={row.is_correct ? colors.success : colors.danger}
            />
            <Text
              className="flex-1"
              accessibilityLabel={t(row.is_correct ? "play.rightLabel" : "play.wrongLabel", {
                question: stems.get(row.question_id) ?? "",
              })}
            >
              {stems.get(row.question_id) ?? ""}
            </Text>
          </View>
        ))}
      </Card>
      <Button title={t("play.again")} size="lg" onPress={onAgain} />
      <Button title={t("play.backToPlay")} variant="ghost" onPress={() => router.back()} />
    </View>
  );
}

export function DemoRunScreen() {
  const { t, formatNumber } = useLocale();
  const demo = useDemoQuestions();
  const questions = demo.data ?? [];
  const run = useDemoRun(questions);
  const save = useSaveDemoRun();
  const kind = useQueryStateKind({ ...demo, hasData: demo.data !== undefined });

  function finish() {
    save.mutate(run.answers);
  }

  function again() {
    save.reset();
    run.restart();
    void demo.refetch();
  }

  let body;
  if (!demo.data) {
    body = <StateView kind={kind ?? "loading"} onRetry={() => void demo.refetch()} />;
  } else if (questions.length === 0) {
    body = <StateView kind="empty" title={t("play.soonTitle")} message={t("play.soonBody")} />;
  } else if (save.data) {
    body = <ResultCard result={save.data} questions={questions} onAgain={again} />;
  } else if (run.finished) {
    body = (
      <View className="gap-3">
        {save.isError ? (
          <Banner tone="danger" icon="warn">
            <Text>{t(isNetworkError(save.error) ? "play.saveOffline" : "play.saveFailed")}</Text>
          </Banner>
        ) : null}
        <Card>
          <Text variant="title">{t("play.allAnswered")}</Text>
          <Text muted className="mt-1">
            {t("play.nothingCounted")}
          </Text>
        </Card>
        <Button
          title={save.isError ? t("play.tryAgain") : t("play.seeScore")}
          size="lg"
          loading={save.isPending}
          disabled={save.isPending}
          onPress={finish}
        />
      </View>
    );
  } else if (run.question) {
    body = (
      <View className="gap-4">
        <Text variant="caption" accessibilityLiveRegion="polite">
          {t("play.progress", {
            n: formatNumber(run.position + 1),
            total: formatNumber(questions.length),
          })}
        </Text>
        <QuestionCard question={run.question} selected={run.selected} onToggle={run.toggle} />
        <Button
          title={run.position + 1 === questions.length ? t("play.finish") : t("play.next")}
          size="lg"
          disabled={run.selected.length === 0}
          onPress={run.answer}
        />
      </View>
    );
  }

  return (
    <Screen scroll edges={["top"]}>
      <Header title={t("play.demoTitle")} />
      {body}
    </Screen>
  );
}
