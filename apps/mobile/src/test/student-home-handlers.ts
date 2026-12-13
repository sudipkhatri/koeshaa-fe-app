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
    http.get(`${API}/api/v1/me/prompts/dismissals`, () => ok([])),
    http.get(`${API}/api/v1/me/daily-sets/today`, () => ok(null)),
    http.get(`${API}/api/v1/me/practice/candidates`, () =>
      ok({
        day: "2026-04-14",
        enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9E1",
        set_size: 10,
        due_count: 0,
        started_chapter_ids: [],
        ideas: [],
      }),
    ),
    http.get(`${API}/api/v1/me/week`, () => ok({ streak: 0, studied_count: 0, days: [] })),
    http.get(`${API}/api/v1/me/first-minute`, () => ok({ items: [] })),
    http.get(`${API}/api/v1/me/overview`, () =>
      ok({
        account_type: "student",
        profile: tokensBody("a", "r").data.user,
        parents: [],
        pending_change_requests: [],
        data_saver: false,
      }),
    ),
    http.get(`${API}/api/v1/me/home`, () => ok({ subjects: [] })),
    currentAcademicYearHandler(),
    gradeLevelsHandler(),
    enrollmentsHandler([enrollmentFixture({}, enrolledSubjects)]),
    http.get(`${API}/api/v1/catalog/grade-levels/:grade/free-slice`, () =>
      ok({ grade_level_id: "g7", stream_id: null, subjects: [] }),
    ),
  ];
}
