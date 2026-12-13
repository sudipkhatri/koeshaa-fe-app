import type { components } from "@keoshaa/api-client";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { delay, http, HttpResponse } from "msw";

import { API, errorBody } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";
import { studentHomeHandlers } from "@/test/student-home-handlers";

import { HomeScreen } from "./HomeScreen";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

type HomeSubject = components["schemas"]["HomeSubject"];
type HomeRead = components["schemas"]["HomeRead"];
type ChapterIndexItem = components["schemas"]["ChapterIndexItem"];
type EnrollmentSubject = components["schemas"]["EnrollmentSubjectRead"];

const MATHS = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";
const SCIENCE = "01J9Z8Y7X6W5V4T3S2R1Q0P9N2";
const FRACTIONS = "01J9Z8Y7X6W5V4T3S2R1Q0P9C2";
const STAR_FAILED = "Could not save the star. Try again.";

function homeSubject(id: string, name: string, overrides: Partial<HomeSubject> = {}): HomeSubject {
  return {
    id,
    name,
    kind: "compulsory",
    availability: "available",
    starred: false,
    star_position: null,
    ideas_total: 12,
    learnt_by_tier: { core: { learnt: 3, total: 12 } },
    due_today: 0,
    chapter_count: 2,
    ...overrides,
  };
}

const home = (extra: Partial<HomeRead> = {}): HomeRead => ({
  subjects: [
    homeSubject(MATHS, "Mathematics"),
    homeSubject(SCIENCE, "Science", { starred: true, star_position: 0 }),
  ],
  ...extra,
});

const ok = (data: unknown) => HttpResponse.json({ success: true, data, meta: {} });

function chapterIndexItem(id: string, name: string, index: number): ChapterIndexItem {
  return {
    id,
    number: index + 1,
    name,
    status: "in_progress",
    ideas_total: 6,
    learnt: 0,
    due_today: 0,
    video_count: 0,
    locked: false,
    reviewed: false,
  };
}

const enrolledMaths: EnrollmentSubject = {
  subject_id: MATHS,
  code: "mathematics",
  name: "Mathematics",
  kind: "compulsory",
  added_at: "2026-01-01T00:00:00Z",
};

/** First `GET /me/home` answers; later ones never do, so the screen can only show local state. */
function serveHomeOnce(body: HomeRead = home()) {
  let calls = 0;
  server.use(
    http.get(`${API}/api/v1/me/home`, async () => {
      calls += 1;
      if (calls > 1) await delay("infinite");
      return ok(body);
    }),
  );
}

/** A request that waits until the test calls `finish`, then answers with `respond`. */
function heldRequest(respond: () => Response) {
  let release: (() => void) | undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    finish: () => act(async () => release?.()),
    resolver: async () => {
      await released;
      return respond();
    },
  };
}

const failed = () => HttpResponse.json(errorBody("BOOM"), { status: 500 });
const noContent = () => new HttpResponse(null, { status: 204 });
const starToggle = (subject: string, checked?: boolean) =>
  screen.findByRole("checkbox", {
    name: `Star ${subject}`,
    ...(checked === undefined ? {} : { checked }),
  });

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() => {
  server.use(...studentHomeHandlers([enrolledMaths]));
  server.use(http.get(`${API}/api/v1/me/home`, () => ok(home())));
});
afterEach(() => {
  server.resetHandlers();
  jest.clearAllMocks();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

describe("Home subjects", () => {
  it("lists starred subjects first with the ideas learnt", async () => {
    await renderSignedIn(<HomeScreen />);
    await starToggle("Science", true);
    const [first, second] = screen.getAllByRole("checkbox", { name: /^Star / });
    expect(first).toHaveAccessibleName("Star Science");
    expect(second).toHaveAccessibleName("Star Mathematics");
    expect(screen.getAllByText("3 of 12 ideas learnt")).toHaveLength(2);
  });

  it("opens a class subject from its card", async () => {
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(
      await screen.findByRole("button", { name: "Mathematics, 3 of 12 ideas learnt" }),
    );
    expect(routerMock.push).toHaveBeenCalledWith({
      pathname: "/learn/subject/[id]",
      params: { id: "mathematics" },
    });
  });

  it("does not offer a subject outside the class as a button", async () => {
    await renderSignedIn(<HomeScreen />);
    await starToggle("Science");
    expect(screen.getByLabelText("Science, 3 of 12 ideas learnt")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Science, 3 of 12 ideas learnt" })).toBeNull();
  });

  it("stars a subject at once and asks the server to keep it", async () => {
    const starred: string[] = [];
    server.use(
      http.put(`${API}/api/v1/me/starred-subjects/:subjectId`, async ({ params }) => {
        starred.push(String(params.subjectId));
        await delay("infinite");
        return noContent();
      }),
    );
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(await starToggle("Mathematics", false));
    await starToggle("Mathematics", true);
    const [first, second] = screen.getAllByRole("checkbox", { name: /^Star / });
    expect(first).toHaveAccessibleName("Star Science");
    expect(second).toHaveAccessibleName("Star Mathematics");
    await waitFor(() => expect(starred).toEqual([MATHS]));
  });

  it("unstars a subject with a delete", async () => {
    const unstarred: string[] = [];
    server.use(
      http.delete(`${API}/api/v1/me/starred-subjects/:subjectId`, async ({ params }) => {
        unstarred.push(String(params.subjectId));
        await delay("infinite");
        return noContent();
      }),
    );
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(await starToggle("Science", true));
    await starToggle("Science", false);
    await waitFor(() => expect(unstarred).toEqual([SCIENCE]));
  });

  it("puts the star back and says so when the server refuses", async () => {
    serveHomeOnce();
    const put = heldRequest(failed);
    server.use(http.put(`${API}/api/v1/me/starred-subjects/:subjectId`, put.resolver));
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(await starToggle("Mathematics", false));
    await starToggle("Mathematics", true);

    await put.finish();
    expect(await screen.findByText(STAR_FAILED)).toBeTruthy();
    expect(await starToggle("Mathematics", false)).toBeTruthy();
  });

  it("keeps a second star change when the first one fails", async () => {
    serveHomeOnce();
    const put = heldRequest(failed);
    server.use(
      http.put(`${API}/api/v1/me/starred-subjects/:subjectId`, put.resolver),
      http.delete(`${API}/api/v1/me/starred-subjects/:subjectId`, async () => {
        await delay("infinite");
        return noContent();
      }),
    );
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(await starToggle("Mathematics", false));
    fireEvent.press(await starToggle("Science", true));
    await starToggle("Science", false);

    await put.finish();
    expect(await screen.findByText(STAR_FAILED)).toBeTruthy();
    expect(await starToggle("Mathematics", false)).toBeTruthy();
    expect(await starToggle("Science", false)).toBeTruthy();
  });

  it("shows a busy placeholder row while Home loads", async () => {
    server.use(http.get(`${API}/api/v1/me/home`, () => delay("infinite")));
    await renderSignedIn(<HomeScreen />);
    expect(await screen.findByText("Your subjects")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Loading" })).toBeBusy();
  });

  it("shows an error and loads the subjects on Try again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/v1/me/home`, () => {
        calls += 1;
        return calls === 1 ? failed() : ok(home());
      }),
    );
    await renderSignedIn(<HomeScreen />);
    expect(await screen.findByText("Oops, that was on us")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(await starToggle("Mathematics")).toBeTruthy();
  });

  it("shows No connection and loads the subjects on Try again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/v1/me/home`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : ok(home());
      }),
    );
    await renderSignedIn(<HomeScreen />);
    expect(await screen.findByText("No connection")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(await starToggle("Mathematics")).toBeTruthy();
  });

  it("explains the empty row when the student has no subjects yet", async () => {
    server.use(http.get(`${API}/api/v1/me/home`, () => ok({ subjects: [] })));
    await renderSignedIn(<HomeScreen />);
    expect(
      await screen.findByText("Subjects for your class will appear here when they are ready."),
    ).toBeTruthy();
  });
});

describe("Continue reading", () => {
  const readingPosition = {
    subject_id: MATHS,
    chapter_id: FRACTIONS,
    topic_id: "t1",
    step_slug: "s",
  };

  function serveChapters() {
    const requested: string[] = [];
    server.use(
      http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, ({ params }) => {
        requested.push(String(params.subjectId));
        return ok({
          subject_id: MATHS,
          availability: "available",
          chapters: [
            chapterIndexItem("c1", "Whole numbers", 0),
            chapterIndexItem(FRACTIONS, "Fractions", 1),
          ],
        });
      }),
    );
    return requested;
  }

  it("opens the chapter the student last read", async () => {
    server.use(http.get(`${API}/api/v1/me/home`, () => ok(home({ continue: readingPosition }))));
    serveChapters();
    await renderSignedIn(<HomeScreen />);
    fireEvent.press(
      await screen.findByRole("button", { name: "Continue reading Fractions, Mathematics" }),
    );
    expect(routerMock.push).toHaveBeenCalledWith({
      pathname: "/learn/chapter/[ref]",
      params: { ref: "mathematics:1" },
    });
  });

  it("stays hidden and skips the chapter lookup when there is nothing to continue", async () => {
    const requested = serveChapters();
    await renderSignedIn(<HomeScreen />);
    await starToggle("Mathematics");
    expect(screen.queryByText("Continue reading")).toBeNull();
    expect(requested).toEqual([]);
  });

  it("looks the chapter up and stays hidden when it is no longer in the subject", async () => {
    server.use(
      http.get(`${API}/api/v1/me/home`, () =>
        ok(home({ continue: { ...readingPosition, chapter_id: "gone" } })),
      ),
    );
    const requested = serveChapters();
    await renderSignedIn(<HomeScreen />);
    await waitFor(() => expect(requested).toEqual([MATHS]));
    expect(screen.queryByText("Continue reading")).toBeNull();
  });
});
