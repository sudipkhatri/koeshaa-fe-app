import type { components } from "@keoshaa/api-client";
import { http, HttpResponse } from "msw";

import {
  API,
  currentAcademicYearHandler,
  enrollmentFixture,
  enrollmentsHandler,
  gradeLevelsHandler,
  tokensBody,
} from "./api";

const ok = (data: unknown) => HttpResponse.json({ success: true, data, meta: {} });

/** Every request a signed-in student's Home makes, answered with an enrolled class and no activity. */
export function studentHomeHandlers(
  enrolledSubjects?: readonly components["schemas"]["EnrollmentSubjectRead"][],
) {
  return [
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
    http.get(`${API}/api/v1/me`, () =>
      ok({
        user: tokensBody("a", "r").data.user,
        account_type: "student",
        mfa_enabled: false,
        second_device_notice: false,
        missing_consents: [],
      }),
    ),
    http.get(`${API}/api/v1/me/prompts`, () => ok([])),
    http.get(`${API}/api/v1/me/daily-sets/today`, () => ok(null)),
    http.get(`${API}/api/v1/me/practice/candidates`, () => ok([])),
    http.get(`${API}/api/v1/me/home`, () => ok({ subjects: [] })),
    currentAcademicYearHandler(),
    gradeLevelsHandler(),
    enrollmentsHandler([enrollmentFixture({}, enrolledSubjects)]),
    http.get(`${API}/api/v1/catalog/grade-levels/:grade/free-slice`, () =>
      ok({ grade_level_id: "g7", stream_id: null, subjects: [] }),
    ),
  ];
}
