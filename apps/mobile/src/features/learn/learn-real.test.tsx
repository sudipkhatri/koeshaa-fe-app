import { fireEvent, screen } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { Linking } from "react-native";
import type { ReactElement } from "react";

import {
  API,
  currentAcademicYearHandler,
  enrollmentsHandler,
  enrollmentFixture,
  gradeLevelsHandler,
  memoryTokenStore,
  testCore,
  tokensBody,
} from "@/test/api";
import { renderWithProviders } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";

import { ContentScreen } from "./ContentScreen";
import { ChapterScreen } from "./ChapterScreen";
import { SubjectScreen } from "./SubjectScreen";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

beforeAll(() => server.listen());
beforeEach(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
});
afterEach(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.resetHandlers();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

describe("ContentScreen with a bad reference (demo data)", () => {
  it.each(["nonsense", "maths:1", "maths:99:0", "maths:0:99", "../x:1:2"])(
    "shows the not-found state for %s",
    async (ref) => {
      await renderWithProviders(<ContentScreen contentRef={ref} />);
      expect(await screen.findByText("Nothing here yet")).toBeTruthy();
    },
  );

  it("opens a valid reference", async () => {
    await renderWithProviders(<ContentScreen contentRef={["maths:0:0"]} />);
    expect(await screen.findByText("Lesson content is on its way")).toBeTruthy();
  });
});

const SUBJECT = "s1";
const CHAPTER = "01J9Z8Y7X6W5V4T3S2R1Q0P9N7";

function emptyChapters() {
  return http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () =>
    HttpResponse.json({
      success: true,
      data: { subject_id: SUBJECT, availability: "available", chapters: [] },
      meta: {},
    }),
  );
}

function chaptersNamed(name: string) {
  return http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () =>
    HttpResponse.json({
      success: true,
      data: {
        subject_id: SUBJECT,
        availability: "available",
        chapters: [
          {
            id: CHAPTER,
            number: 1,
            name,
            status: "open",
            ideas_total: 10,
            learnt: 0,
            due_today: 0,
            video_count: 1,
            locked: false,
            reviewed: false,
          },
        ],
      },
      meta: {},
    }),
  );
}

function emptyTopics() {
  return http.get(`${API}/api/v1/me/chapters/:chapterId/topics`, () =>
    HttpResponse.json({
      success: true,
      data: {
        chapter_id: CHAPTER,
        topics: [],
        update_notice: { count: 0, hidden: true },
      },
      meta: {},
    }),
  );
}

function topicsNamed(name: string) {
  return http.get(`${API}/api/v1/me/chapters/:chapterId/topics`, () =>
    HttpResponse.json({
      success: true,
      data: {
        chapter_id: CHAPTER,
        topics: [
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9T1",
            number: 1,
            name,
            question_title: "What is pressure?",
            concepts: 1,
            ideas: 4,
            learnt: 1,
            due_today: 2,
            has_video: true,
            step_slug: "intro",
          },
        ],
        update_notice: { count: 2, hidden: false },
      },
      meta: {},
    }),
  );
}

describe("real subjects", () => {
  async function renderReal(
    ui: ReactElement,
    extras: ReturnType<typeof emptyChapters>[] = [emptyChapters()],
  ) {
    process.env.EXPO_PUBLIC_USE_MOCKS = "0";
    const store = memoryTokenStore("refresh-1");
    await store.setTokens({ accessToken: "a1", expiresInSeconds: 900 });
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(tokensBody("a2", "r2"))),
      currentAcademicYearHandler(),
      gradeLevelsHandler(),
      enrollmentsHandler([enrollmentFixture()]),
      ...extras,
    );
    await renderWithProviders(ui, undefined, testCore(store));
  }

  it("says chapters are coming soon when the subject index is empty", async () => {
    await renderReal(<SubjectScreen id="mathematics" />);
    expect(await screen.findByText("Chapters are coming soon")).toBeTruthy();
    expect(screen.queryByText(/Fractions/)).toBeNull();
  });

  it("shows chapter names from the subject chapters API", async () => {
    await renderReal(<SubjectScreen id="mathematics" />, [chaptersNamed("Algebra")]);
    expect(await screen.findByText("Algebra")).toBeTruthy();
    expect(screen.queryByText("Chapters are coming soon")).toBeNull();
    expect(screen.queryByText(/Fractions/)).toBeNull();
  });

  it("shows an error when the subject chapters call fails", async () => {
    await renderReal(<SubjectScreen id="mathematics" />, [
      http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () =>
        HttpResponse.json(
          { success: false, error: { code: "HTTP_500", message: "no" } },
          { status: 500 },
        ),
      ),
    ]);
    expect(await screen.findByText("Oops, that was on us")).toBeTruthy();
  });

  it("says there is no connection when the subject chapters call cannot be reached", async () => {
    await renderReal(<SubjectScreen id="mathematics" />, [
      http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () => HttpResponse.error()),
    ]);
    expect(await screen.findByText("No connection")).toBeTruthy();
  });

  it("lists topics from the chapter topics API", async () => {
    await renderReal(<ChapterScreen chapterRef="mathematics:0" />, [
      chaptersNamed("Algebra"),
      topicsNamed("Pressure"),
    ]);
    expect(await screen.findByText("Pressure")).toBeTruthy();
    expect(screen.getByText(/2 updates/)).toBeTruthy();
    expect(screen.queryByText("Introduction")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Report a problem" }));
    expect(await screen.findByText("What is wrong here?")).toBeTruthy();
  });

  it("says lessons are coming soon when topics are empty", async () => {
    await renderReal(<ChapterScreen chapterRef="mathematics:0" />, [
      chaptersNamed("Algebra"),
      emptyTopics(),
    ]);
    expect(await screen.findByText("Lessons are coming soon")).toBeTruthy();
  });

  const frameWithExam = http.get(`${API}/api/v1/me/chapters/:chapterId`, () =>
    HttpResponse.json({
      success: true,
      data: {
        id: CHAPTER,
        number: 1,
        name: "Algebra",
        reviewed: false,
        locked: false,
        tabs: ["topics", "exam"],
        topic_count: 1,
        topics: [],
      },
      meta: {},
    }),
  );

  it("opens the Exam tab from the address and switches back to topics", async () => {
    await renderReal(<ChapterScreen chapterRef="mathematics:0" tab="exam" />, [
      chaptersNamed("Algebra"),
      topicsNamed("Pressure"),
      frameWithExam,
      http.get(`${API}/api/v1/me/chapters/:chapterId/exam`, () =>
        HttpResponse.json({
          success: true,
          data: {
            chapter_id: CHAPTER,
            meter: [],
            check: null,
            test: null,
            best_test_score: null,
            stamped: false,
            most_asked: [],
          },
          meta: {},
        }),
      ),
    ]);
    expect(await screen.findByText("What is still missing")).toBeTruthy();
    expect(screen.queryByText("Pressure")).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: "Topics" }));
    expect(routerMock.setParams).toHaveBeenCalledWith({ tab: "topics" });
  });

  it("hides the tabs when the chapter has no exam", async () => {
    await renderReal(<ChapterScreen chapterRef="mathematics:0" tab="exam" />, [
      chaptersNamed("Algebra"),
      topicsNamed("Pressure"),
    ]);
    expect(await screen.findByText("Pressure")).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Exam" })).toBeNull();
  });

  it("does not fall back to a demo subject for an unknown id", async () => {
    await renderReal(<SubjectScreen id="maths" />);
    expect(await screen.findByText("Nothing here yet")).toBeTruthy();
    expect(screen.queryByText(/Fractions/)).toBeNull();
  });

  const TOPIC = "01J9Z8Y7X6W5V4T3S2R1Q0P9T1";
  const VIDEO = "01J9Z8Y7X6W5V4T3S2R1Q0P9V1";

  function topicDetail(url: string) {
    return [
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
            chapter: { id: CHAPTER, number: 1, name: "Algebra", locked: false, reviewed: false },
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
          data: { url, captions_url: null, expires_at: "2026-04-14T05:00:00Z" },
          meta: {},
        }),
      ),
    ];
  }

  it("opens the signed video url", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderReal(<ContentScreen contentRef="mathematics:0:0" />, [
      chaptersNamed("Algebra"),
      topicsNamed("Pressure"),
      ...topicDetail("https://cdn.example/video.m3u8"),
    ]);
    await fireEvent.press(await screen.findByRole("button", { name: "Play video" }));
    expect(openURL).toHaveBeenCalledWith("https://cdn.example/video.m3u8");
    openURL.mockRestore();
  });

  it("hides play when the signed video has no url", async () => {
    await renderReal(<ContentScreen contentRef="mathematics:0:0" />, [
      chaptersNamed("Algebra"),
      topicsNamed("Pressure"),
      ...topicDetail(""),
    ]);
    expect(await screen.findByText("Video link is ready on this phone.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Play video" })).toBeNull();
  });
});
