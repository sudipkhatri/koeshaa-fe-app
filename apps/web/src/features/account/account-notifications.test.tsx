import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { setAccessToken } from "@/lib/session";
import { API, server } from "@/test/server";

import { AccountNotifications } from "./AccountNotifications";
import { apiError, renderAccount } from "@/test/account-test-utils";

const LIST = `${API}/api/v1/notifications`;
const FIRST = "01J9Z8Y7X6W5V4T3S2R1Q0P9A1";
const SECOND = "01J9Z8Y7X6W5V4T3S2R1Q0P9A2";

function notification(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    kind: "delivery.failed",
    title: "7 deliveries failed in the last hour",
    body: "SMS to Nepal numbers is returning 503 from the gateway.",
    url: "/admin/deliveries",
    data: {},
    read_at: null,
    created_at: "2026-12-02T01:29:00Z",
    ...overrides,
  };
}

function listed(items: unknown[], nextCursor: string | null = null) {
  return HttpResponse.json({
    success: true,
    data: items,
    meta: { pagination: { limit: 20, next_cursor: nextCursor, has_more: nextCursor !== null } },
  });
}

const preferences = [
  {
    kind: "delivery.failed",
    description: "A delivery failed",
    mandatory: false,
    channels: [
      { channel: "in_app", mode: "instant", allowed_modes: ["instant", "daily", "weekly", "off"] },
      { channel: "email", mode: "daily", allowed_modes: ["instant", "daily", "weekly", "off"] },
      { channel: "sms", mode: "off", allowed_modes: [] },
    ],
  },
  {
    kind: "security.event",
    description: "Security on your account",
    mandatory: true,
    channels: [
      { channel: "in_app", mode: "instant", allowed_modes: ["instant"] },
      { channel: "email", mode: "instant", allowed_modes: ["instant"] },
    ],
  },
];

function serve(
  opts: { items?: unknown[]; unread?: number; onList?: (query: URLSearchParams) => void } = {},
) {
  server.use(
    http.get(LIST, ({ request }) => {
      opts.onList?.(new URL(request.url).searchParams);
      return listed(
        opts.items ?? [
          notification(FIRST),
          notification(SECOND, { read_at: "2026-12-01T00:00:00Z", title: "Older" }),
        ],
      );
    }),
    http.get(`${LIST}/unread-count`, () =>
      HttpResponse.json({ success: true, data: { unread: opts.unread ?? 1 } }),
    ),
    http.get(`${LIST}/preferences`, () => HttpResponse.json({ success: true, data: preferences })),
  );
}

function inbox(): HTMLElement {
  const section = screen.getByRole("group", { name: "Show" }).closest("section");
  if (!section) throw new Error("no inbox");
  return section;
}

afterEach(() => setAccessToken(null));

describe("notifications inbox", () => {
  it("lists notifications and marks one read", async () => {
    let marked = "";
    serve();
    server.use(
      http.post(`${LIST}/:id/read`, ({ params }) => {
        marked = String(params.id);
        return HttpResponse.json({
          success: true,
          data: notification(FIRST, { read_at: "2026-12-02T02:00:00Z" }),
        });
      }),
    );
    renderAccount(<AccountNotifications />);

    expect(await screen.findByText("7 deliveries failed in the last hour")).toBeTruthy();
    expect(screen.getByText("1 unread")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Open" })[0]?.getAttribute("href")).toBe(
      "/admin/deliveries",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Mark “7 deliveries failed in the last hour” read" }),
    );
    await waitFor(() => expect(marked).toBe(FIRST));
  });

  it("shows only unread ones when asked, with their own empty state", async () => {
    const queries: string[] = [];
    serve({ onList: (query) => queries.push(query.toString()) });
    renderAccount(<AccountNotifications />);
    await screen.findByText("Older");
    server.use(
      http.get(LIST, ({ request }) => {
        queries.push(new URL(request.url).searchParams.toString());
        return listed([]);
      }),
    );
    fireEvent.click(within(inbox()).getByRole("button", { name: /^Unread/ }));

    expect(await screen.findByText("Nothing unread")).toBeTruthy();
    expect(queries.at(-1)).toContain("unread=true");
    expect(queries[0]).not.toContain("unread");
  });

  it("marks everything read", async () => {
    let called = false;
    serve({ unread: 3 });
    server.use(
      http.post(`${LIST}/read-all`, () => {
        called = true;
        return HttpResponse.json({ success: true, data: { marked_read: 3 } });
      }),
    );
    renderAccount(<AccountNotifications />);
    await screen.findByText("3 unread");
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    await waitFor(() => expect(called).toBe(true));
  });

  it("cannot mark all read when nothing is unread", async () => {
    serve({ unread: 0 });
    renderAccount(<AccountNotifications />);
    await screen.findByText("Older");
    expect(screen.getByRole("button", { name: "Mark all read" })).toHaveProperty("disabled", true);
  });

  it("pages forward with the cursor", async () => {
    const cursors: (string | null)[] = [];
    serve();
    server.use(
      http.get(LIST, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        cursors.push(cursor);
        return cursor
          ? listed([notification(SECOND, { title: "Page two" })])
          : listed([notification(FIRST)], "next-1");
      }),
    );
    renderAccount(<AccountNotifications />);
    await screen.findByText("7 deliveries failed in the last hour");
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(await screen.findByText("Page two")).toBeTruthy();
    expect(cursors).toContain("next-1");
  });

  it("does not follow links that are not web addresses", async () => {
    serve({ items: [notification(FIRST, { url: "javascript:alert(1)" })] });
    renderAccount(<AccountNotifications />);
    await screen.findByText("7 deliveries failed in the last hour");
    expect(screen.queryByRole("link", { name: "Open" })).toBeNull();
  });

  it("says when there are no notifications yet", async () => {
    serve({ items: [], unread: 0 });
    renderAccount(<AccountNotifications />);
    expect(await screen.findByText("No notifications yet")).toBeTruthy();
  });

  it("offers a retry when the list cannot load", async () => {
    serve();
    server.use(http.get(LIST, () => apiError("HTTP_500", 500)));
    renderAccount(<AccountNotifications />);
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("goes live when the stream opens and refreshes on each event", async () => {
    let unreadCalls = 0;
    let push = () => undefined as void;
    setAccessToken("access-token");
    serve();
    server.use(
      http.get(`${LIST}/unread-count`, () => {
        unreadCalls += 1;
        return HttpResponse.json({ success: true, data: { unread: unreadCalls } });
      }),
      http.get(`${LIST}/stream`, ({ request }) => {
        expect(request.headers.get("Authorization")).toBe("Bearer access-token");
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            push = () =>
              controller.enqueue(
                new TextEncoder().encode('event: notification\ndata: {"id":"x"}\n\n'),
              );
          },
        });
        return new HttpResponse(body, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    renderAccount(<AccountNotifications />);
    expect(await screen.findByText("Live — new ones arrive without a refresh")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/^\d+ unread$/)).toBeTruthy());
    const before = unreadCalls;
    push();
    await waitFor(() => expect(unreadCalls).toBeGreaterThan(before));
  });
});

describe("notification preferences", () => {
  it("saves only the changed choices", async () => {
    let body: unknown;
    serve();
    server.use(
      http.put(`${LIST}/preferences`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: preferences });
      }),
    );
    renderAccount(<AccountNotifications />);
    const email = await screen.findByLabelText("Email for A delivery failed");
    expect(screen.getByRole("button", { name: "Save preferences" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent.change(email, { target: { value: "weekly" } });
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));

    await waitFor(() =>
      expect(body).toEqual({
        changes: [{ kind: "delivery.failed", channel: "email", mode: "weekly" }],
      }),
    );
    expect(await screen.findByText("Preferences saved")).toBeTruthy();
  });

  it("shows required kinds as always on and unsupported channels as unavailable", async () => {
    serve();
    renderAccount(<AccountNotifications />);
    await screen.findByText("Security on your account");
    expect(screen.getByText("Always on")).toBeTruthy();
    expect(screen.queryByLabelText("Email for Security on your account")).toBeNull();
    expect(screen.getAllByText("Not available").length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the choice when saving fails", async () => {
    serve();
    server.use(http.put(`${LIST}/preferences`, () => HttpResponse.error()));
    renderAccount(<AccountNotifications />);
    const email = await screen.findByLabelText("Email for A delivery failed");
    fireEvent.change(email, { target: { value: "off" } });
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));
    expect(await screen.findByText(/connection/i)).toBeTruthy();
    expect(screen.getByLabelText("Email for A delivery failed")).toHaveProperty("value", "off");
  });
});
