import { router } from "expo-router";

import type { StartOutcome } from "@/features/enrollment/start-api";
import type { StreamId } from "@/features/session/mock";

/** After a class is picked: optionals (if needed), confirm, or home when a correction is done. */
export function continueAfterPick(outcome: StartOutcome) {
  if (outcome.kind === "corrected") {
    router.replace("/home");
    return;
  }
  const params = {
    enrollmentId: outcome.enrollmentId,
    grade: String(outcome.grade),
    stream: outcome.stream ?? "",
  };
  if (outcome.kind === "needsOptionals") {
    router.push({ pathname: "/onboarding/pick-optionals", params: { ...params, mode: "correct" } });
    return;
  }
  if (outcome.pool.optionalRequired > 0) {
    router.push({ pathname: "/onboarding/pick-optionals", params });
    return;
  }
  router.push({ pathname: "/onboarding/enrol-confirm", params });
}

export function enrolConfirmParams(input: {
  enrollmentId: string;
  grade: number;
  stream: StreamId | null;
  deferred?: boolean;
  optionals?: string;
}) {
  return {
    enrollmentId: input.enrollmentId,
    grade: String(input.grade),
    stream: input.stream ?? "",
    deferred: input.deferred ? "1" : "0",
    optionals: input.optionals ?? "",
  };
}
