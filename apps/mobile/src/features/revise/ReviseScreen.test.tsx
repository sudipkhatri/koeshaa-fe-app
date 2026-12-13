import type { components } from "@keoshaa/api-client";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { delay, http, HttpResponse } from "msw";

import { API, errorBody } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { routerMock } from "@/test/router-mock";
import { server } from "@/test/server";
import { studentHomeHandlers } from "@/test/student-home-handlers";

import { ReviseScreen } from "./ReviseScreen";

jest.mock("expo-router", () => ({ router: jest.requireActual("@/test/router-mock").routerMock }));

type ReviseItem = components["schemas"]["ReviseItemRead"];
type ReviseRead = components["schemas"]["ReviseRead"];
type EnrollmentSubject = components["schemas"]["EnrollmentSubjectRead"];
type ChapterIndexItem = components["schemas"]["ChapterIndexItem"];

const MATHS = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";
const CHAPTER = "01J9Z8Y7X6W5V4T3S2R1Q0P9C1";
const REMOVE_FAILED = "Could not remove that. Try again.";

const enrolledMaths: EnrollmentSubject = {
  subject_id: MATHS,
  code: "mathematics",
  name: "Mathematics",
  kind: "compulsory",
  added_at: "2026-01-01T00:00:00Z",
};

const item = (id: string, overrides: Partial<ReviseItem> = {}): ReviseItem => ({
  item_type: "idea",
  item_id: id,
  type: "theory",
  title: id,
  subject_id: MATHS,
  chapter_id: CHAPTER,
  mistake_stage: null,
  due_on: null,
  saved_at: null,
  ...overrides,
});

const revise = (extra: Partial<ReviseRead> = {}): ReviseRead => ({
  missed: [],
  due: [],
  saved: [],
  missed_truncated: false,
  due_truncated: false,
  saved_next_cursor: null,
  counts_by_type: {},
  ...extra,
});

const ok = (data: unknown) => HttpResponse.json({ success: true, data, meta: {} });
const failed = () => HttpResponse.json(errorBody("BOOM"), { status: 500 });
const noContent = () => new HttpResponse(null, { status: 204 });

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

/** First `GET /me/revise` answers; later ones never do, so the screen can only show local state. */
function serveReviseOnce(body: ReviseRead = revise()) {
  let calls = 0;
  server.use(
    http.get(`${API}/api/v1/me/revise`, async () => {
      calls += 1;
      if (calls > 1) await delay("infinite");
      return ok(body);
    }),
  );
}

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

beforeAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "0";
  server.listen();
});
beforeEach(() => {
  server.use(...studentHomeHandlers([enrolledMaths]));
  server.use(http.get(`${API}/api/v1/me/revise`, () => ok(revise())));
});
afterEach(() => {
  server.resetHandlers();
  jest.clearAllMocks();
});
afterAll(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "1";
  server.close();
});

describe("ReviseScreen", () => {
  it("lists Missed, Due and Saved with type chips", async () => {
    server.use(
      http.get(`${API}/api/v1/me/revise`, () =>
        ok(
          revise({
            missed: [item("missed-1")],
            due: [item("due-1", { type: "numerical", due_on: "2026-04-01" })],
            saved: [item("saved-1", { type: "objective", saved_at: "2026-03-01T00:00:00Z" })],
            counts_by_type: { theory: 1, numerical: 1, objective: 1 },
          }),
        ),
      ),
    );
    await renderSignedIn(<ReviseScreen />);
    expect(await screen.findByText("Missed")).toBeTruthy();
    expect(screen.getByText("Due")).toBeTruthy();
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(screen.getByRole("button", { name: "All" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Theory, 1 items" })).toBeTruthy();
    expect(screen.getByText("missed-1")).toBeTruthy();
    expect(screen.getByText("due-1")).toBeTruthy();
    expect(screen.getByText("saved-1")).toBeTruthy();
  });

  it("shows empty copy when there is nothing to revise", async () => {
    await renderSignedIn(<ReviseScreen />);
    expect(await screen.findByText("Nothing to revise")).toBeTruthy();
    expect(screen.getByText("Mistakes you make and ideas you save will show here.")).toBeTruthy();
  });

  it("shows a busy state while Revise loads", async () => {
    server.use(http.get(`${API}/api/v1/me/revise`, () => delay("infinite")));
    await renderSignedIn(<ReviseScreen />);
    expect(await screen.findByText("Revise")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Loading" })).toBeBusy();
  });

  it("shows an error and loads on Try again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/v1/me/revise`, () => {
        calls += 1;
        return calls === 1
          ? failed()
          : ok(revise({ missed: [item("back")], counts_by_type: { theory: 1 } }));
      }),
    );
    await renderSignedIn(<ReviseScreen />);
    expect(await screen.findByText("Oops, that was on us")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("back")).toBeTruthy();
  });

  it("shows no connection and recovers on Try again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/v1/me/revise`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.error()
          : ok(revise({ missed: [item("online")], counts_by_type: { theory: 1 } }));
      }),
    );
    await renderSignedIn(<ReviseScreen />);
    expect(await screen.findByText("No connection")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("online")).toBeTruthy();
  });

  it("removes an item at once and asks the server to keep it gone", async () => {
    const removed: string[] = [];
    server.use(
      http.get(`${API}/api/v1/me/revise`, () =>
        ok(revise({ missed: [item("gone"), item("stay")], counts_by_type: { theory: 2 } })),
      ),
      http.delete(`${API}/api/v1/me/revise/:itemType/:itemId`, async ({ params }) => {
        removed.push(String(params.itemId));
        await delay("infinite");
        return noContent();
      }),
    );
    await renderSignedIn(<ReviseScreen />);
    fireEvent.press(await screen.findByRole("button", { name: "Remove gone from Revise" }));
    await waitFor(() => expect(screen.queryByText("gone")).toBeNull());
    expect(screen.getByText("stay")).toBeTruthy();
    await waitFor(() => expect(removed).toEqual(["gone"]));
  });

  it("puts the item back and says so when the server refuses", async () => {
    serveReviseOnce(revise({ missed: [item("keep")], counts_by_type: { theory: 1 } }));
    const del = heldRequest(failed);
    server.use(http.delete(`${API}/api/v1/me/revise/:itemType/:itemId`, del.resolver));
    await renderSignedIn(<ReviseScreen />);
    fireEvent.press(await screen.findByRole("button", { name: "Remove keep from Revise" }));
    await waitFor(() => expect(screen.queryByText("keep")).toBeNull());

    await del.finish();
    expect(await screen.findByText(REMOVE_FAILED)).toBeTruthy();
    expect(await screen.findByText("keep")).toBeTruthy();
  });

  it("keeps a second removal when the first one fails", async () => {
    serveReviseOnce(
      revise({
        missed: [item("a"), item("b")],
        counts_by_type: { theory: 2 },
      }),
    );
    const first = heldRequest(failed);
    server.use(
      http.delete(`${API}/api/v1/me/revise/:itemType/:itemId`, async ({ params }) => {
        if (params.itemId === "a") return first.resolver();
        await delay("infinite");
        return noContent();
      }),
    );
    await renderSignedIn(<ReviseScreen />);
    fireEvent.press(await screen.findByRole("button", { name: "Remove a from Revise" }));
    fireEvent.press(await screen.findByRole("button", { name: "Remove b from Revise" }));
    await waitFor(() => {
      expect(screen.queryByText("a")).toBeNull();
      expect(screen.queryByText("b")).toBeNull();
    });

    await first.finish();
    expect(await screen.findByText(REMOVE_FAILED)).toBeTruthy();
    expect(await screen.findByText("a")).toBeTruthy();
    expect(screen.queryByText("b")).toBeNull();
  });

  it("opens the chapter for an item", async () => {
    server.use(
      http.get(`${API}/api/v1/me/revise`, () =>
        ok(revise({ missed: [item("open-me")], counts_by_type: { theory: 1 } })),
      ),
      http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () =>
        ok({
          subject_id: MATHS,
          availability: "available",
          chapters: [
            chapterIndexItem("other", "Warm-up", 0),
            chapterIndexItem(CHAPTER, "Fractions", 1),
          ],
        }),
      ),
    );
    await renderSignedIn(<ReviseScreen />);
    fireEvent.press(await screen.findByRole("button", { name: /^open-me,/ }));
    await waitFor(() =>
      expect(routerMock.push).toHaveBeenCalledWith({
        pathname: "/learn/chapter/[ref]",
        params: { ref: "mathematics:1" },
      }),
    );
  });

  it("says so when the chapter is gone", async () => {
    server.use(
      http.get(`${API}/api/v1/me/revise`, () =>
        ok(revise({ missed: [item("gone-ch")], counts_by_type: { theory: 1 } })),
      ),
      http.get(`${API}/api/v1/me/subjects/:subjectId/chapters`, () =>
        ok({
          subject_id: MATHS,
          availability: "available",
          chapters: [chapterIndexItem("other", "Warm-up", 0)],
        }),
      ),
    );
    await renderSignedIn(<ReviseScreen />);
    fireEvent.press(await screen.findByRole("button", { name: /^gone-ch,/ }));
    expect(await screen.findByText("That chapter is not in your class any more.")).toBeTruthy();
    expect(routerMock.push).not.toHaveBeenCalled();
  });
});
