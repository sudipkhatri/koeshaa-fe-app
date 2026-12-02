import type { ApiClient } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { phoneForApi } from "@/features/auth/identifier";
import type { StreamId } from "@/features/session/mock";
import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

import {
  MOCK_CLASS,
  MOCK_POOL,
  loadClassInfo,
  loadGrades,
  loadPool,
  streamIdFor,
  type ClassInfo,
  type SubjectPool,
} from "./api";

/** Reasons a pick cannot go ahead, found before any request; shown like a server code. */
type EnrolmentCode = "DRAFT_GRADE_DIFFERS" | "ENROLLMENT_UNAVAILABLE" | "WINDOW_CLOSED";

function enrolmentError(code: EnrolmentCode): ApiError {
  return new ApiError(409, { code, message: code });
}

/** Everything that depends on the class: subjects, chapters, access, practice and prompts. */
function refreshAfterEnrolment(queryClient: QueryClient): void {
  for (const queryKey of [
    keys.enrollments,
    keys.access,
    keys.prompts,
    keys.dailySetToday,
    keys.practiceCandidates,
    keys.subjects,
    keys.chapters,
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

interface PickClassInput {
  grade: number;
  stream: StreamId | null;
}

interface Target extends PickClassInput {
  enrollmentId: string;
  pool: SubjectPool;
}

/**
 * `draft`: continue onboarding. `corrected`: the confirmed class was changed in its window.
 * `needsOptionals`: the new class asks for optionals, so pick them before correcting.
 */
export type StartOutcome =
  ({ kind: "draft" } & Target) | { kind: "corrected" } | ({ kind: "needsOptionals" } & Target);

async function targetIds(api: ApiClient, grade: number, stream: StreamId | null) {
  const code = `c${grade}`;
  const gradeId = (await loadGrades(api)).find((grade) => grade.code === code)?.id;
  if (!gradeId) throw enrolmentError("ENROLLMENT_UNAVAILABLE");
  const streamId = stream ? await streamIdFor(api, code, stream) : null;
  return { gradeId, streamId };
}

async function submitCorrection(
  api: ApiClient,
  input: PickClassInput & { enrollmentId: string; optionalSubjectIds?: string[] },
): Promise<void> {
  const { gradeId, streamId } = await targetIds(api, input.grade, input.stream);
  await api.POST("/api/v1/me/enrollments/{enrollment_id}/corrections", {
    params: { path: { enrollment_id: input.enrollmentId } },
    body: {
      grade_level_id: gradeId,
      stream_id: streamId,
      ...(input.optionalSubjectIds ? { optional_subject_ids: input.optionalSubjectIds } : {}),
    },
  });
}

async function createDraft(api: ApiClient, gradeId: string): Promise<string> {
  const currentYear = await api.GET("/api/v1/catalog/academic-years/current");
  const yearId = currentYear.data?.data.id;
  if (!yearId) throw enrolmentError("ENROLLMENT_UNAVAILABLE");
  const created = await api.POST("/api/v1/me/enrollments", {
    body: { academic_year_id: yearId, grade_level_id: gradeId },
  });
  const enrollmentId = created.data?.data.id;
  if (!enrollmentId) throw enrolmentError("ENROLLMENT_UNAVAILABLE");
  return enrollmentId;
}

async function correctConfirmed(
  api: ApiClient,
  existing: ClassInfo & { enrollmentId: string },
  input: PickClassInput,
): Promise<StartOutcome> {
  if (!existing.windowOpen) throw enrolmentError("WINDOW_CLOSED");
  const pool = await loadPool(api, input.grade, input.stream);
  const classChanges = existing.grade !== input.grade || existing.stream !== input.stream;
  if (classChanges && pool.optionalRequired > 0 && !existing.optionalsDeferred) {
    return { kind: "needsOptionals", enrollmentId: existing.enrollmentId, ...input, pool };
  }
  await submitCorrection(api, { enrollmentId: existing.enrollmentId, ...input });
  return { kind: "corrected" };
}

/**
 * Creates or updates a draft enrolment (stream set) without confirming it. A confirmed class is
 * corrected instead, while its window is open. A draft keeps its class: the backend cannot change it.
 */
export function useStartEnrollment() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: PickClassInput): Promise<StartOutcome> => {
      if (!api) {
        const draftClass: ClassInfo = {
          ...MOCK_CLASS,
          ...input,
          confirmed: false,
          enrollmentId: "d1",
        };
        queryClient.setQueryData(keys.enrollments, draftClass);
        return { kind: "draft", enrollmentId: "d1", ...input, pool: MOCK_POOL };
      }
      const existing = await loadClassInfo(api);
      if (existing?.enrollmentId && existing.state !== "draft") {
        return correctConfirmed(api, { ...existing, enrollmentId: existing.enrollmentId }, input);
      }
      if (existing?.enrollmentId && existing.grade !== input.grade) {
        throw enrolmentError("DRAFT_GRADE_DIFFERS");
      }
      const { gradeId, streamId } = await targetIds(api, input.grade, input.stream);
      const enrollmentId = existing?.enrollmentId ?? (await createDraft(api, gradeId));
      const pool = await loadPool(api, input.grade, input.stream);
      await api.PATCH("/api/v1/me/enrollments/{enrollment_id}", {
        params: { path: { enrollment_id: enrollmentId } },
        body: {
          stream_id: streamId,
          draft_step: pool.optionalRequired > 0 ? 3 : 4,
          optionals_deferred: pool.optionalRequired === 0 ? false : null,
        },
      });
      return { kind: "draft", enrollmentId, ...input, pool };
    },
    onSuccess: () => refreshAfterEnrolment(queryClient),
  });
}

/** Changes a confirmed class to one whose pool asks for optionals, with those optionals. */
export function useCorrectEnrollment() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: PickClassInput & { enrollmentId: string; optionalSubjectIds: string[] },
    ) => {
      if (api) await submitCorrection(api, input);
    },
    onSuccess: () => refreshAfterEnrolment(queryClient),
  });
}

/**
 * A draft saves optionals with PATCH (`/optionals` refuses drafts). A confirmed enrolment whose
 * optionals were put off chooses them with `/optionals`.
 */
export function useChooseOptionals() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      enrollmentId: string;
      optionalSubjectIds: string[];
      deferred: boolean;
      draft: boolean;
    }) => {
      if (!api) return;
      const enrollmentPath = { params: { path: { enrollment_id: input.enrollmentId } } };
      if (!input.draft) {
        await api.POST("/api/v1/me/enrollments/{enrollment_id}/optionals", {
          ...enrollmentPath,
          body: { optional_subject_ids: input.optionalSubjectIds },
        });
        return;
      }
      await api.PATCH("/api/v1/me/enrollments/{enrollment_id}", {
        ...enrollmentPath,
        body: input.deferred
          ? { optionals_deferred: true, draft_step: 4 }
          : {
              optional_subject_ids: input.optionalSubjectIds,
              optionals_deferred: false,
              draft_step: 4,
            },
      });
    },
    onSuccess: () => refreshAfterEnrolment(queryClient),
  });
}

export function useConfirmEnrollment() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      enrollmentId: string;
      optionalsDeferred?: boolean;
      optionalSubjectIds?: string[];
      parentPhone?: string;
    }) => {
      if (!api) {
        queryClient.setQueryData<ClassInfo>(keys.enrollments, (current) =>
          current ? { ...current, confirmed: true } : MOCK_CLASS,
        );
        return;
      }
      const enrollmentPath = { params: { path: { enrollment_id: input.enrollmentId } } };
      const optionalSubjectIds = input.optionalSubjectIds ?? [];
      if (input.optionalsDeferred || optionalSubjectIds.length > 0 || input.parentPhone) {
        await api.PATCH("/api/v1/me/enrollments/{enrollment_id}", {
          ...enrollmentPath,
          body: {
            ...(input.optionalsDeferred ? { optionals_deferred: true } : {}),
            ...(optionalSubjectIds.length > 0
              ? { optional_subject_ids: optionalSubjectIds, optionals_deferred: false }
              : {}),
            ...(input.parentPhone
              ? {
                  parent_contact: { kind: "phone" as const, value: phoneForApi(input.parentPhone) },
                }
              : {}),
            draft_step: 5,
          },
        });
      }
      await api.POST("/api/v1/me/enrollments/{enrollment_id}/confirm", enrollmentPath);
    },
    onSuccess: () => refreshAfterEnrolment(queryClient),
  });
}
