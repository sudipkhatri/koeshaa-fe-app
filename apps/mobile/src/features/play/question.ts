import type { components } from "@keoshaa/api-client";
import { z } from "zod";

type DemoQuestion = components["schemas"]["DemoQuestionRead"];

export interface PlayableQuestion {
  id: string;
  stem: string;
  choices: string[];
  multiple: boolean;
}

const choicesSchema = z.object({ choices: z.array(z.string().min(1)).min(2) });

/** Questions the app can mark by choice; anything else in the set is left out of the run. */
export function playableQuestions(questions: readonly DemoQuestion[]): PlayableQuestion[] {
  return questions.flatMap((question) => {
    const parsed = choicesSchema.safeParse(question.options);
    if (!parsed.success) return [];
    return [
      {
        id: question.id,
        stem: question.stem,
        choices: parsed.data.choices,
        multiple: question.kind === "multi",
      },
    ];
  });
}
