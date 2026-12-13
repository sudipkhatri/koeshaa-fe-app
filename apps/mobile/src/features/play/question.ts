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

/** A choice list the student can tap. Anything else (null, written, a single option) is not playable. */
export function choiceList(options: unknown): string[] | null {
  const parsed = choicesSchema.safeParse(options);
  return parsed.success ? parsed.data.choices : null;
}

/** Questions the app can mark by choice; anything else in the set is left out of the run. */
export function playableQuestions(questions: readonly DemoQuestion[]): PlayableQuestion[] {
  return questions.flatMap((question) => {
    const choices = choiceList(question.options);
    if (!choices) return [];
    return [
      {
        id: question.id,
        stem: question.stem,
        choices,
        multiple: question.kind === "multi",
      },
    ];
  });
}
