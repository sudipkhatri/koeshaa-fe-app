import { renderHook, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";

import { SessionRoot } from "@/features/session";
import { AppProviders } from "@/lib/providers";
import { defaultPreferences } from "@/lib/preferences";
import { API, memoryTokenStore, testCore, tokensBody } from "@/test/api";
import { server } from "@/test/server";

import {
  useFinishAttempt,
  usePutDailySetDay,
  useStartAttempt,
  useSubmitAnswers,
} from "./practice-writes-api";

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() =>
  server.use(
    http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
  ),
);
afterEach(() => server.resetHandlers());
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

async function signedInCore() {
  const store = memoryTokenStore("refresh-1");
  await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
  return testCore(store);
}

function wrapperFor(core: Awaited<ReturnType<typeof signedInCore>>) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AppProviders initial={defaultPreferences} retryQueries={false} queryGcTime={Infinity}>
        <SessionRoot core={core}>{children}</SessionRoot>
      </AppProviders>
    );
  };
}

describe("practice write hooks", () => {
  it("posts an answer batch", async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/me/answers`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          success: true,
          data: { accepted: 1, duplicates: 0, cursor: "2026-04-14T04:00:00Z" },
          meta: {},
        });
      }),
    );
    const { result } = await renderHook(() => useSubmitAnswers(), {
      wrapper: wrapperFor(await signedInCore()),
    });
    const answer = {
      id: "01J9Z8Y7X6W5V4T3S2R1Q0P9A1",
      question_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1",
      question_revision: 1,
      choice: ["A"],
      sure: true,
      time_ms: 1200,
      context: "today10" as const,
      is_extra: false,
      answered_at: "2026-04-14T04:00:00Z",
    };
    await result.current.mutateAsync([answer]);
    expect(body).toEqual({ answers: [answer] });
  });

  it("starts and finishes an attempt", async () => {
    const attemptId = "01J9Z8Y7X6W5V4T3S2R1Q0P9T1";
    server.use(
      http.post(`${API}/api/v1/me/attempts`, async ({ request }) => {
        const payload = (await request.json()) as { activity_id: string; question_ids: string[] };
        return HttpResponse.json({
          success: true,
          data: {
            id: attemptId,
            activity_id: payload.activity_id,
            question_ids: payload.question_ids,
            started_at: "2026-04-14T04:00:00Z",
          },
          meta: {},
        });
      }),
      http.post(`${API}/api/v1/me/attempts/${attemptId}/finish`, async ({ request }) => {
        const payload = (await request.json()) as { answer_ids: string[] };
        expect(payload.answer_ids).toEqual(["01J9Z8Y7X6W5V4T3S2R1Q0P9A1"]);
        return HttpResponse.json({
          success: true,
          data: {
            id: attemptId,
            activity_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1",
            score: 1,
            total: 1,
            passed: true,
            best_score: 1,
            results: [],
          },
          meta: {},
        });
      }),
    );
    const core = await signedInCore();
    const start = await renderHook(() => useStartAttempt(), { wrapper: wrapperFor(core) });
    const started = await start.result.current.mutateAsync({
      activity_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9C1",
      question_ids: ["01J9Z8Y7X6W5V4T3S2R1Q0P9Q1", "01J9Z8Y7X6W5V4T3S2R1Q0P9Q2"],
    });
    expect(started.id).toBe(attemptId);
    const finish = await renderHook(() => useFinishAttempt(), { wrapper: wrapperFor(core) });
    const finished = await finish.result.current.mutateAsync({
      attemptId,
      answerIds: ["01J9Z8Y7X6W5V4T3S2R1Q0P9A1"],
    });
    await waitFor(() => expect(finished.passed).toBe(true));
  });

  it("stores a daily set for a day and returns the existing set on 409", async () => {
    const setId = "01J9Z8Y7X6W5V4T3S2R1Q0P9S1";
    const enrollmentId = "01J9Z8Y7X6W5V4T3S2R1Q0P9E1";
    const body = {
      built_at: "2026-04-14T04:00:00Z",
      enrollment_id: enrollmentId,
      cards: [
        {
          position: 1,
          question_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1",
          question_revision: 1,
          idea_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9D1",
          reason: "revise" as const,
        },
      ],
    };
    const stored = {
      id: setId,
      day: "2026-04-14",
      enrollment_id: enrollmentId,
      built_at: body.built_at,
      size: 1,
      answered: 0,
      finished_at: null,
      cards: body.cards.map((card) => ({ ...card, mystery_kind: null })),
      extras: 0,
      next_position: 1,
      tomorrow_idea_id: null,
    };
    let puts = 0;
    server.use(
      http.put(`${API}/api/v1/me/daily-sets/2026-04-14`, () => {
        puts += 1;
        if (puts === 1) {
          return HttpResponse.json({ success: true, data: stored, meta: {} }, { status: 201 });
        }
        return HttpResponse.json(
          {
            success: false,
            error: { code: "SET_EXISTS", message: "A set already exists" },
            data: stored,
            meta: {},
          },
          { status: 409 },
        );
      }),
      http.get(`${API}/api/v1/me/daily-sets/today`, () =>
        HttpResponse.json({ success: true, data: stored, meta: {} }),
      ),
    );
    const { result } = await renderHook(() => usePutDailySetDay(), {
      wrapper: wrapperFor(await signedInCore()),
    });
    const created = await result.current.mutateAsync({ day: "2026-04-14", body });
    expect(created.id).toBe(setId);
    const existing = await result.current.mutateAsync({ day: "2026-04-14", body });
    expect(existing.id).toBe(setId);
    expect(puts).toBe(2);
  });
});
