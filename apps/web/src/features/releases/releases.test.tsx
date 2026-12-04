import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";
import { nextVersion, openRelease } from "./releases-api";
import { useReleasesPublishedStore } from "./releases-published-store";
import { ReleasesScreen } from "./ReleasesScreen";

const YEAR = "01J9Z8Y7X6W5V4T3S2R1Q0P9Y1";
const GRADE = "01J9Z8Y7X6W5V4T3S2R1Q0P9G9";
const MATH = "01J9Z8Y7X6W5V4T3S2R1Q0P9S1";
const OPEN = "01J9Z8Y7X6W5V4T3S2R1Q0P9R8";
const LIVE = "01J9Z8Y7X6W5V4T3S2R1Q0P9R7";
const OLD = "01J9Z8Y7X6W5V4T3S2R1Q0P9R6";
const COURSE = "01J9Z8Y7X6W5V4T3S2R1Q0P9C1";
const PUBLISHER = "01J9Z8Y7X6W5V4T3S2R1Q0P9U1";

function listed(data: unknown[], total = data.length) {
  return HttpResponse.json({
    success: true,
    data,
    meta: { pagination: { limit: 100, offset: 0, total } },
  });
}

const openRow = {
  id: OPEN,
  subject_id: MATH,
  version: 8,
  notes: "Quadratic extras",
  published_at: null,
  published_by: null,
  unpublished_at: null,
  created_at: "2026-10-20T04:15:00Z",
  is_open: true,
  is_pinned: false,
  pinned_course_count: 0,
  item_count: 0,
  approved_count: 0,
  pending_count: 0,
};

const liveRow = {
  id: LIVE,
  subject_id: MATH,
  version: 7,
  notes: "Board set",
  published_at: "2026-10-19T04:15:00Z",
  published_by: PUBLISHER,
  unpublished_at: null,
  created_at: "2026-10-01T04:15:00Z",
  is_open: false,
  is_pinned: true,
  pinned_course_count: 1,
  item_count: 0,
  approved_count: 0,
  pending_count: 0,
};

const oldRow = {
  id: OLD,
  subject_id: MATH,
  version: 6,
  notes: null,
  published_at: "2026-09-01T04:15:00Z",
  published_by: null,
  unpublished_at: null,
  created_at: "2026-08-01T04:15:00Z",
  is_open: false,
  is_pinned: false,
  pinned_course_count: 0,
  item_count: 0,
  approved_count: 0,
  pending_count: 0,
};

function mockReleases(releases: unknown[] = [openRow, liveRow, oldRow]) {
  server.use(
    http.get(`${API}/api/v1/curriculum/academic-years`, () =>
      listed([
        {
          id: YEAR,
          label: "2083",
          starts_on: "2026-04-14",
          ends_on: "2027-04-13",
          is_current: true,
        },
      ]),
    ),
    http.get(`${API}/api/v1/curriculum/grade-levels`, () =>
      listed([
        {
          id: GRADE,
          code: "9",
          name: "Class 9",
          sort_order: 9,
          has_streams: false,
          final_exam_name: "",
          retired_at: null,
        },
      ]),
    ),
    http.get(`${API}/api/v1/curriculum/subjects`, () =>
      listed([
        {
          id: MATH,
          grade_level_id: GRADE,
          stream_id: null,
          code: "mat9",
          name: "Mathematics",
          curriculum_order: 1,
          retired_at: null,
          in_pool: false,
          pool_kind: null,
          availability: "available",
        },
      ]),
    ),
    http.get(`${API}/api/v1/content/releases`, ({ request }) => {
      const subject = new URL(request.url).searchParams.get("subject_id");
      if (subject !== MATH) return listed([]);
      return listed(releases);
    }),
    http.get(`${API}/api/v1/content/courses`, () =>
      listed([
        {
          id: COURSE,
          subject_id: MATH,
          academic_year_id: YEAR,
          content_release_id: LIVE,
          status: "live",
          visibility: "everyone",
          starts_on: "2026-04-14",
          ends_on: "2027-04-13",
        },
      ]),
    ),
    http.get(`${API}/api/v1/users/${PUBLISHER}`, () =>
      HttpResponse.json({
        success: true,
        data: {
          id: PUBLISHER,
          account_kind: "staff",
          status: "active",
          name: "Maya Rai",
          date_of_birth: null,
          dob_source: null,
          source: "staff",
          locale: "en",
          mfa_required: false,
          must_change_password: false,
          under_13: null,
          identifiers: [],
          created_at: "2026-01-01T00:00:00Z",
          purge_after: null,
        },
      }),
    ),
  );
}

describe("openRelease and nextVersion", () => {
  it("picks the unpublished release with the highest version", () => {
    expect(openRelease([liveRow, openRow, oldRow])?.id).toBe(OPEN);
    expect(openRelease([liveRow, oldRow])).toBeUndefined();
  });

  it("returns one more than the highest version", () => {
    expect(nextVersion([])).toBe(1);
    expect(nextVersion([liveRow, openRow])).toBe(9);
  });
});

describe("admin releases", () => {
  beforeEach(() => useReleasesPublishedStore.getState().reset());

  it("shows the open card, pinned version and publisher", async () => {
    mockReleases();
    renderAdmin(<ReleasesScreen />);
    expect(await screen.findByRole("heading", { name: "Releases" })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: /v8/ })).toBeTruthy();
    expect(screen.getAllByText("Mathematics · Class 9").length).toBeGreaterThan(0);
    expect(screen.getByText(/A release is a numbered snapshot/i)).toBeTruthy();
    expect(screen.getByText("Open")).toBeTruthy();
    expect(screen.getByText("Quadratic extras")).toBeTruthy();
    expect(screen.getByText("Pinned")).toBeTruthy();
    expect(await screen.findByText("Maya Rai")).toBeTruthy();
    expect(screen.getByText("In use")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pin this" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Unpublish" }).length).toBe(2);
    expect(screen.getByText(/Publishing can be undone/i)).toBeTruthy();
    expect(screen.queryByText(/There is no unpublish/i)).toBeNull();
    expect((screen.getByRole("button", { name: /Start v9/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.getAllByText(/API to be added/).length).toBeGreaterThan(0);
  });

  it("lists the items that block a publish", async () => {
    const chapter = "01J9Z8Y7X6W5V4T3S2R1Q0P9H1";
    mockReleases();
    server.use(
      http.post(`${API}/api/v1/content/releases/${OPEN}/publish`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "UNREVIEWED_ITEMS",
              message: "Some items are not approved",
              details: [{ field: `chapter:${chapter}`, code: "NOT_APPROVED", message: "chapter" }],
            },
          },
          { status: 409 },
        ),
      ),
    );
    renderAdmin(<ReleasesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish v8" }));
    fireEvent.click(screen.getByRole("button", { name: "Publish it" }));
    expect(await screen.findByText("Some items are not approved yet.")).toBeTruthy();
    expect(screen.getByText(/These need a decision/)).toBeTruthy();
    expect(screen.getByText(`Chapter ${chapter}`)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to changes" }).getAttribute("href")).toBe(
      "/admin/content/changes",
    );
  });

  it("asks for a reason before unpublishing a published release", async () => {
    const bodies: unknown[] = [];
    mockReleases([liveRow, oldRow]);
    server.use(
      http.post(`${API}/api/v1/content/releases/${LIVE}/unpublish`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({
          success: true,
          data: {
            ...liveRow,
            is_open: true,
            is_pinned: false,
            unpublished_at: "2026-10-22T04:15:00Z",
          },
        });
      }),
    );
    renderAdmin(<ReleasesScreen />);
    const buttons = await screen.findAllByRole("button", { name: "Unpublish" });
    const pinnedUnpublish = buttons[0];
    if (!pinnedUnpublish) throw new Error("missing unpublish");
    fireEvent.click(pinnedUnpublish);
    const form = await screen.findByRole("form", { name: "Unpublish v7" });
    fireEvent.click(within(form).getByRole("button", { name: "Unpublish it" }));
    expect(await within(form).findByText("Enter a reason.")).toBeTruthy();
    expect(bodies).toEqual([]);
    fireEvent.change(within(form).getByLabelText("Reason"), {
      target: { value: "Wrong sign-off" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Unpublish it" }));
    await waitFor(() => expect(bodies).toEqual([{ reason: "Wrong sign-off" }]));
  });

  it("starts a release when none is open", async () => {
    const created: unknown[] = [];
    mockReleases([liveRow]);
    server.use(
      http.post(`${API}/api/v1/content/releases`, async ({ request }) => {
        created.push(await request.json());
        return HttpResponse.json({
          success: true,
          data: {
            ...openRow,
            notes: null,
            created_at: "2026-10-21T04:15:00Z",
          },
        });
      }),
    );
    renderAdmin(<ReleasesScreen />);
    expect(await screen.findByText("There is no open release for this subject.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Start v8/ }));
    await waitFor(() => expect(created).toEqual([{ subject_id: MATH, notes: null }]));
  });

  it("asks before publishing the open release", async () => {
    const published: string[] = [];
    mockReleases();
    server.use(
      http.post(`${API}/api/v1/content/releases/${OPEN}/publish`, () => {
        published.push(OPEN);
        return HttpResponse.json({
          success: true,
          data: { ...openRow, published_at: "2026-10-21T04:15:00Z", published_by: PUBLISHER },
        });
      }),
    );
    renderAdmin(<ReleasesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish v8" }));
    fireEvent.click(screen.getByRole("button", { name: "Publish it" }));
    await waitFor(() => expect(published).toEqual([OPEN]));
  });

  it("pins a published release onto the current-year course", async () => {
    const pins: unknown[] = [];
    mockReleases([liveRow, oldRow]);
    server.use(
      http.put(`${API}/api/v1/content/courses/${COURSE}/release`, async ({ request }) => {
        pins.push(await request.json());
        return HttpResponse.json({
          success: true,
          data: {
            id: COURSE,
            subject_id: MATH,
            academic_year_id: YEAR,
            content_release_id: OLD,
            status: "live",
            visibility: "everyone",
            starts_on: "2026-04-14",
            ends_on: "2027-04-13",
          },
        });
      }),
    );
    renderAdmin(<ReleasesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Pin this" }));
    await waitFor(() => expect(pins).toEqual([{ content_release_id: OLD }]));
  });

  it("shows empty published when the subject has only an open release", async () => {
    mockReleases([openRow]);
    renderAdmin(<ReleasesScreen />);
    expect(await screen.findByRole("heading", { name: "No published releases" })).toBeTruthy();
  });

  it("shows no connection when releases cannot be loaded", async () => {
    mockReleases();
    server.use(http.get(`${API}/api/v1/content/releases`, () => HttpResponse.error()));
    renderAdmin(<ReleasesScreen />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("shows that the list is forbidden", async () => {
    mockReleases();
    server.use(
      http.get(`${API}/api/v1/content/releases`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderAdmin(<ReleasesScreen />);
    expect(await screen.findByRole("heading", { name: "You cannot do this." })).toBeTruthy();
  });
});
