import { renderHook, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";

import { SessionRoot } from "@/features/session";
import { AppProviders } from "@/lib/providers";
import { defaultPreferences } from "@/lib/preferences";
import { API, memoryTokenStore, testCore, tokensBody } from "@/test/api";
import { server } from "@/test/server";

import {
  useChapterExercise,
  useDashboardLayout,
  useExamYears,
  useFirstMinute,
  useOverview,
  usePromptDismissals,
  useResetDashboardLayout,
  useSaveDashboardLayout,
  useSearch,
  useTopic,
  useVideoSource,
} from "./study-reads-api";

const CHAPTER = "01J9Z8Y7X6W5V4T3S2R1Q0P9C1";
const TOPIC = "01J9Z8Y7X6W5V4T3S2R1Q0P9T1";
const VIDEO = "01J9Z8Y7X6W5V4T3S2R1Q0P9V1";
const IDEA = "01J9Z8Y7X6W5V4T3S2R1Q0P9D1";
const COURSE = "01J9Z8Y7X6W5V4T3S2R1Q0P9K1";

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

describe("study read hooks", () => {
  it("loads chapter exercise items", async () => {
    server.use(
      http.get(`${API}/api/v1/me/chapters/${CHAPTER}/exercise`, () =>
        HttpResponse.json({
          success: true,
          data: {
            chapter_id: CHAPTER,
            items: [
              {
                book_number: "1",
                position: 1,
                question_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1",
                stem: "What is pressure?",
                model_answer: "Force per area",
              },
            ],
          },
          meta: {},
        }),
      ),
    );
    const { result } = await renderHook(() => useChapterExercise(CHAPTER), {
      wrapper: wrapperFor(await signedInCore()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items[0]?.stem).toBe("What is pressure?");
  });

  it("loads a topic and a video source", async () => {
    server.use(
      http.get(`${API}/api/v1/me/topics/${TOPIC}`, () =>
        HttpResponse.json({
          success: true,
          data: {
            topic: {
              id: TOPIC,
              number: 1,
              slug: "pressure",
              question: "What is pressure?",
              name: "Pressure",
              overview: "Force over area",
            },
            chapter: {
              id: CHAPTER,
              number: 2,
              name: "Fluids",
              locked: false,
              reviewed: true,
            },
            steps: [
              {
                id: "01J9Z8Y7X6W5V4T3S2R1Q0P9S1",
                position: 1,
                slug: "watch",
                kind: "video",
                concept_id: null,
                video_id: VIDEO,
                video_ready: true,
              },
            ],
            concepts: [],
          },
          meta: {},
        }),
      ),
      http.get(`${API}/api/v1/me/videos/${VIDEO}/source`, () =>
        HttpResponse.json({
          success: true,
          data: {
            url: "https://cdn.example/video.m3u8",
            captions_url: null,
            expires_at: "2026-04-14T05:00:00Z",
          },
          meta: {},
        }),
      ),
    );
    const core = await signedInCore();
    const topic = await renderHook(() => useTopic(TOPIC), { wrapper: wrapperFor(core) });
    await waitFor(() => expect(topic.result.current.isSuccess).toBe(true));
    expect(topic.result.current.data?.topic.name).toBe("Pressure");
    const video = await renderHook(() => useVideoSource(VIDEO), { wrapper: wrapperFor(core) });
    await waitFor(() => expect(video.result.current.isSuccess).toBe(true));
    expect(video.result.current.data?.url).toContain("video.m3u8");
  });

  it("loads exam years for an idea", async () => {
    server.use(
      http.get(`${API}/api/v1/me/ideas/${IDEA}/exam-years`, () =>
        HttpResponse.json({ success: true, data: { years: [2079, 2080] }, meta: {} }),
      ),
    );
    const { result } = await renderHook(() => useExamYears(IDEA), {
      wrapper: wrapperFor(await signedInCore()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.years).toEqual([2079, 2080]);
  });

  it("loads first-minute, overview and prompt dismissals", async () => {
    server.use(
      http.get(`${API}/api/v1/me/first-minute`, () =>
        HttpResponse.json({
          success: true,
          data: {
            items: [
              {
                idea_id: "00000000-0000-4000-8000-000000000001",
                question_id: "00000000-0000-4000-8000-000000000002",
                stem: "Warm-up",
                options: null,
                kind: "mcq",
                revision: 1,
              },
            ],
          },
          meta: {},
        }),
      ),
      http.get(`${API}/api/v1/me/overview`, () =>
        HttpResponse.json({
          success: true,
          data: {
            account_type: "student",
            profile: {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9U1",
              account_kind: "member",
              status: "active",
              name: "Asha",
              date_of_birth: null,
              dob_source: null,
              source: "self",
              locale: "en",
              mfa_required: false,
              must_change_password: false,
              under_13: false,
              identifiers: [],
              created_at: "2026-01-01T00:00:00Z",
              purge_after: null,
            },
            parents: [],
            pending_change_requests: [],
            data_saver: false,
          },
          meta: {},
        }),
      ),
      http.get(`${API}/api/v1/me/prompts/dismissals`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              prompt: "first_minute",
              dismissed_at: "2026-04-14T04:00:00Z",
              times: 1,
            },
          ],
          meta: {},
        }),
      ),
    );
    const core = await signedInCore();
    const first = await renderHook(() => useFirstMinute(), { wrapper: wrapperFor(core) });
    const overview = await renderHook(() => useOverview(), { wrapper: wrapperFor(core) });
    const dismissals = await renderHook(() => usePromptDismissals(), {
      wrapper: wrapperFor(core),
    });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(overview.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(dismissals.result.current.isSuccess).toBe(true));
    expect(first.result.current.data?.items).toHaveLength(1);
    expect(overview.result.current.data?.account_type).toBe("student");
    expect(dismissals.result.current.data?.[0]?.prompt).toBe("first_minute");
  });

  it("searches a course when q and course_id are set", async () => {
    let seenQ = "";
    let seenCourse = "";
    server.use(
      http.get(`${API}/api/v1/me/search`, ({ request }) => {
        const url = new URL(request.url);
        seenQ = url.searchParams.get("q") ?? "";
        seenCourse = url.searchParams.get("course_id") ?? "";
        return HttpResponse.json({
          success: true,
          data: {
            query: seenQ,
            results: [
              {
                kind: "chapter",
                ref_id: CHAPTER,
                chapter_id: CHAPTER,
                chapter_title: "Fluids",
                topic_id: null,
                title: "Pressure in liquids",
                title_highlights: [],
                snippet: "Force per area",
                snippet_highlights: [],
                in_free_slice: true,
              },
            ],
          },
          meta: {},
        });
      }),
    );
    const { result } = await renderHook(() => useSearch("pressure", COURSE), {
      wrapper: wrapperFor(await signedInCore()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seenQ).toBe("pressure");
    expect(seenCourse).toBe(COURSE);
    expect(result.current.data?.results[0]?.title).toBe("Pressure in liquids");
  });

  it("does not search when the query is too short", async () => {
    const called = jest.fn();
    server.use(
      http.get(`${API}/api/v1/me/search`, () => {
        called();
        return HttpResponse.json({ success: true, data: { query: "p", results: [] }, meta: {} });
      }),
    );
    const { result } = await renderHook(() => useSearch("p", COURSE), {
      wrapper: wrapperFor(await signedInCore()),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(called).not.toHaveBeenCalled();
  });

  it("loads, saves and resets a dashboard layout", async () => {
    let stored: {
      version: number;
      widgets: { id: string; x: number; y: number; w: number; h: number; hidden: boolean }[];
    } | null = {
      version: 1,
      widgets: [{ id: "today", x: 0, y: 0, w: 2, h: 1, hidden: false }],
    };
    server.use(
      http.get(`${API}/api/v1/me/dashboard-layout`, () =>
        HttpResponse.json({
          success: true,
          data: stored
            ? {
                dashboard: "home",
                version: stored.version,
                widgets: stored.widgets,
                updated_at: "2026-04-14T04:00:00Z",
              }
            : null,
          meta: {},
        }),
      ),
      http.put(`${API}/api/v1/me/dashboard-layout`, async ({ request }) => {
        const body = (await request.json()) as NonNullable<typeof stored>;
        stored = body;
        return HttpResponse.json({
          success: true,
          data: {
            dashboard: "home",
            version: body.version,
            widgets: body.widgets,
            updated_at: "2026-04-14T04:30:00Z",
          },
          meta: {},
        });
      }),
      http.delete(`${API}/api/v1/me/dashboard-layout`, () => {
        stored = null;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const wrapper = wrapperFor(await signedInCore());
    const { result } = await renderHook(
      () => ({
        layout: useDashboardLayout("home"),
        save: useSaveDashboardLayout("home"),
        reset: useResetDashboardLayout("home"),
      }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.layout.isSuccess).toBe(true));
    expect(result.current.layout.data?.widgets).toHaveLength(1);

    await result.current.save.mutateAsync({
      version: 2,
      widgets: [{ id: "week", x: 0, y: 1, w: 2, h: 1, hidden: false }],
    });
    await waitFor(() => expect(result.current.layout.data?.version).toBe(2));

    await result.current.reset.mutateAsync();
    await waitFor(() => expect(result.current.layout.data).toBeNull());
  });
});
