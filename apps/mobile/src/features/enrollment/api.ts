import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@keoshaa/api-client";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";
import { streamIds } from "@/features/session/mock";
import type { StreamId } from "@/features/session/mock";

export interface ClassSubject {
  /** Curriculum subject ULID (`EnrollmentSubjectRead.subject_id`). */
  id: string;
  code: string;
  name: string;
  optional: boolean;
}

export interface ClassInfo {
  enrollmentId: string | null;
  /** 1 to 12. */
  grade: number;
  stream: StreamId | null;
  confirmed: boolean;
  subjects: ClassSubject[];
  yearLabel: string | null;
  windowOpen: boolean;
  changesLeft: number;
  windowEndsAt: string | null;
  state: "draft" | "confirmed" | "locked" | "ended" | null;
  /** Optionals were put off at confirm; choosing them later uses `/optionals`. */
  optionalsDeferred: boolean;
}

export interface PoolSubject {
  id: string;
  code: string;
  name: string;
  availability: "available" | "partial" | "coming_soon";
  expectedOn: string | null;
}

export interface SubjectPool {
  optionalRequired: number;
  compulsory: PoolSubject[];
  optional: PoolSubject[];
}

const STREAM_FROM = 11;

export async function loadGrades(api: ApiClient) {
  const { data } = await api.GET("/api/v1/catalog/grade-levels");
  return data?.data ?? [];
}

export async function streamIdFor(
  api: ApiClient,
  grade: string,
  stream: StreamId,
): Promise<string | null> {
  const { data } = await api.GET("/api/v1/catalog/grade-levels/{grade}/pool", {
    params: { path: { grade }, query: { stream } },
  });
  return data?.data.stream_id ?? null;
}

export async function loadPool(
  api: ApiClient,
  grade: number,
  stream: StreamId | null,
): Promise<SubjectPool> {
  const code = `c${grade}`;
  const { data } = await api.GET("/api/v1/catalog/grade-levels/{grade}/pool", {
    params: {
      path: { grade: code },
      query: stream ? { stream } : {},
    },
  });
  const pool = data?.data;
  const map = (row: {
    subject_id: string;
    code: string;
    name: string;
    availability: PoolSubject["availability"];
    expected_on: string | null;
  }): PoolSubject => ({
    id: row.subject_id,
    code: row.code,
    name: row.name,
    availability: row.availability,
    expectedOn: row.expected_on,
  });
  return {
    optionalRequired: pool?.optional_required ?? 0,
    compulsory: (pool?.compulsory ?? []).map(map),
    optional: (pool?.optional ?? []).map(map),
  };
}

export async function loadClassInfo(api: ApiClient): Promise<ClassInfo | null> {
  const [enrollments, year] = await Promise.allSettled([
    api.GET("/api/v1/me/enrollments"),
    api.GET("/api/v1/catalog/academic-years/current"),
  ]);
  if (enrollments.status === "rejected") throw enrollments.reason;
  const current = enrollments.value.data?.data.current[0];
  if (!current) return null;
  const grades = await loadGrades(api);
  const code = grades.find((grade) => grade.id === current.grade_level_id)?.code ?? "";
  const grade = Number(code.replace(/^c/, ""));
  let stream: StreamId | null = null;
  if (current.stream_id && grade >= STREAM_FROM) {
    for (const candidate of streamIds) {
      if ((await streamIdFor(api, code, candidate)) === current.stream_id) {
        stream = candidate;
        break;
      }
    }
  }
  const yearData = year.status === "fulfilled" ? year.value.data?.data : undefined;
  return {
    enrollmentId: current.id,
    grade: Number.isInteger(grade) ? grade : 0,
    stream,
    confirmed: current.state !== "draft",
    subjects: current.subjects.map((s) => ({
      id: s.subject_id,
      code: s.code,
      name: s.name,
      optional: s.kind !== "compulsory",
    })),
    yearLabel: yearData && yearData.id === current.academic_year_id ? yearData.label : null,
    windowOpen: current.window_open,
    changesLeft: current.changes_left,
    windowEndsAt: current.window_ends_at,
    state: current.state,
    optionalsDeferred: current.optionals_deferred,
  };
}

export const MOCK_CLASS: ClassInfo = {
  enrollmentId: "mock-enr",
  grade: 7,
  stream: null,
  confirmed: true,
  subjects: [
    { id: "mock-sci", code: "sci", name: "Science", optional: false },
    { id: "mock-eng", code: "eng", name: "English", optional: false },
  ],
  yearLabel: "2083",
  windowOpen: true,
  changesLeft: 2,
  windowEndsAt: "2026-12-30T18:15:00+05:45",
  state: "confirmed",
  optionalsDeferred: false,
};

export const MOCK_POOL: SubjectPool = {
  optionalRequired: 2,
  compulsory: [
    { id: "c1", code: "phy", name: "Physics", availability: "available", expectedOn: null },
    { id: "c2", code: "che", name: "Chemistry", availability: "available", expectedOn: null },
    { id: "c3", code: "eng", name: "English", availability: "available", expectedOn: null },
  ],
  optional: [
    { id: "o1", code: "bio", name: "Biology", availability: "coming_soon", expectedOn: null },
    { id: "o2", code: "math", name: "Mathematics", availability: "available", expectedOn: null },
    {
      id: "o3",
      code: "cs",
      name: "Computer Science",
      availability: "available",
      expectedOn: null,
    },
  ],
};

/** The student's class this year; `null` data means no class has been picked yet. */
export function useClassInfo() {
  const api = useApi();
  return useQuery({
    queryKey: keys.enrollments,
    staleTime: 5 * 60_000,
    queryFn: () => (api ? loadClassInfo(api) : Promise.resolve(MOCK_CLASS)),
  });
}

export function useSubjectPool(grade: number, stream: StreamId | null, enabled: boolean) {
  const api = useApi();
  return useQuery({
    queryKey: keys.pool(`c${grade}`, stream),
    enabled: enabled && grade > 0,
    staleTime: 5 * 60_000,
    queryFn: () => (api ? loadPool(api, grade, stream) : Promise.resolve(MOCK_POOL)),
  });
}
