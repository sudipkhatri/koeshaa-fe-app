import type { components } from "@keoshaa/api-client";
import { useState } from "react";
import { View } from "react-native";

import { Banner, Button, Card, Chip, StateView, Text, useQueryStateKind } from "@/components/ui";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useChapterExam, useSavedItem } from "../exam-api";
import { useExamYears } from "../study-reads-api";

type TierMeter = components["schemas"]["TierMeter"];
type QuizSummary = components["schemas"]["QuizSummary"];
type MostAskedIdea = components["schemas"]["MostAskedIdea"];

function MeterRow({ meter }: { meter: TierMeter }) {
  const { t, formatNumber } = useLocale();
  const percent = meter.total === 0 ? 0 : Math.round((meter.learnt / meter.total) * 100);
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between gap-2">
        <Text className="font-ui-semibold capitalize">{meter.tier}</Text>
        <Text variant="caption">
          {t("exam.meterLine", {
            learnt: formatNumber(meter.learnt),
            total: formatNumber(meter.total),
            missing: formatNumber(meter.missing),
          })}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-surface-muted">
        <View className="h-2 rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}

function QuizCard({ title, quiz }: { title: string; quiz: QuizSummary }) {
  const { t, formatNumber } = useLocale();
  return (
    <Card>
      <Text variant="caption" className="font-ui-bold">
        {title}
      </Text>
      <Text className="mt-1 font-ui-semibold">{quiz.title}</Text>
      <Text variant="caption" muted className="mt-1">
        {t("exam.quizQuestions", { n: formatNumber(quiz.question_count) })}
        {quiz.pass_score !== null
          ? ` · ${t("exam.quizPass", { n: formatNumber(quiz.pass_score) })}`
          : ""}
        {quiz.best_score !== null
          ? ` · ${t("exam.quizBest", { n: formatNumber(quiz.best_score) })}`
          : ""}
      </Text>
    </Card>
  );
}

function IdeaRow({ idea }: { idea: MostAskedIdea }) {
  const { t, formatNumber, formatDigits } = useLocale();
  const toast = useToast();
  const saveIdea = useSavedItem("idea");
  const examYears = useExamYears(idea.idea_id);
  const [saved, setSaved] = useState(false);
  const years = examYears.data?.years ?? idea.years;

  function toggle() {
    const next = !saved;
    setSaved(next);
    saveIdea.mutate(
      { itemId: idea.idea_id, saved: next },
      {
        onError: () => {
          setSaved(!next);
          toast(t("exam.saveFailed"));
        },
      },
    );
  }

  return (
    <View className="gap-2 border-b border-border py-3">
      <Text>{idea.statement}</Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text variant="caption" muted className="flex-1">
          {t("exam.askedTimes", { n: formatNumber(idea.times_asked) })}
          {years.length > 0 ? ` · ${years.map(formatDigits).join(", ")}` : ""}
        </Text>
        {idea.learnt ? <Chip variant="tiny" label={t("exam.learnt")} tone="success" /> : null}
        <Button
          variant={saved ? "secondary" : "ghost"}
          icon={saved ? "check" : "plus"}
          title={saved ? t("exam.saved") : t("exam.save")}
          accessibilityLabel={t(saved ? "exam.unsaveIdea" : "exam.saveIdea", {
            idea: idea.statement,
          })}
          onPress={toggle}
          disabled={saveIdea.isPending}
        />
      </View>
    </View>
  );
}

export function ExamTab({ chapterId }: { chapterId: string }) {
  const { t, formatNumber } = useLocale();
  const exam = useChapterExam(chapterId);
  const kind = useQueryStateKind({ ...exam, hasData: Boolean(exam.data) });
  if (!exam.data) return <StateView kind={kind ?? "loading"} onRetry={() => void exam.refetch()} />;
  const {
    meter,
    check,
    test,
    best_test_score: bestTest,
    stamped,
    most_asked: mostAsked,
  } = exam.data;

  return (
    <View className="gap-3">
      {stamped ? (
        <Banner tone="success" icon="check">
          <Text className="font-ui-bold">{t("exam.stamped")}</Text>
        </Banner>
      ) : null}

      <Card>
        <Text variant="caption" className="mb-3 font-ui-bold">
          {t("exam.missingTitle")}
        </Text>
        {meter.length === 0 ? (
          <Text muted>{t("exam.noIdeas")}</Text>
        ) : (
          <View className="gap-3">
            {meter.map((row) => (
              <MeterRow key={row.tier} meter={row} />
            ))}
          </View>
        )}
        {bestTest !== null ? (
          <Text variant="caption" className="mt-3">
            {t("exam.bestTest", { n: formatNumber(bestTest) })}
          </Text>
        ) : null}
      </Card>

      {check ? <QuizCard title={t("exam.check")} quiz={check} /> : null}
      {test ? <QuizCard title={t("exam.test")} quiz={test} /> : null}
      {check || test ? (
        <Text variant="caption" muted>
          {t("exam.attemptLater")}
        </Text>
      ) : null}

      <Card>
        <Text variant="caption" className="font-ui-bold">
          {t("exam.mostAskedTitle")}
        </Text>
        {mostAsked.length === 0 ? (
          <Text muted className="mt-2">
            {t("exam.mostAskedEmpty")}
          </Text>
        ) : (
          mostAsked.map((idea) => <IdeaRow key={idea.idea_id} idea={idea} />)
        )}
      </Card>
    </View>
  );
}
