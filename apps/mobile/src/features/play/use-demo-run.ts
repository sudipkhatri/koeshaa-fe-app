import { useEffect, useRef, useState } from "react";

import { newUlid } from "@/features/shared/ulid";

import type { DemoAnswer } from "./api";
import type { PlayableQuestion } from "./question";

const MAX_TIME_MS = 3_600_000;

export function useDemoRun(questions: readonly PlayableQuestion[]) {
  const [position, setPosition] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [answers, setAnswers] = useState<DemoAnswer[]>([]);
  const shownAt = useRef(0);
  const question = questions[position];

  useEffect(() => {
    shownAt.current = Date.now();
  }, [position]);
  const finished = answers.length === questions.length && questions.length > 0;

  function toggle(index: number) {
    if (!question) return;
    if (!question.multiple) return setSelected([index]);
    setSelected((current) =>
      current.includes(index) ? current.filter((item) => item !== index) : [...current, index],
    );
  }

  function answer() {
    if (!question || selected.length === 0) return;
    const now = Date.now();
    setAnswers((current) => [
      ...current,
      {
        id: newUlid(now),
        question_id: question.id,
        choice: [...selected].sort((left, right) => left - right).map(String),
        sure: false,
        time_ms: Math.min(Math.max(now - shownAt.current, 0), MAX_TIME_MS),
        answered_at: new Date(now).toISOString(),
      },
    ]);
    setSelected([]);
    setPosition((current) => current + 1);
  }

  function restart() {
    setPosition(0);
    setSelected([]);
    setAnswers([]);
  }

  return { question, position, selected, answers, finished, toggle, answer, restart };
}
