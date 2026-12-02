import { render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, server } from "@/test/server";

import { flushPageViews, recordPageView, usePageView } from "./page-views";
import { setAccessToken } from "./session";

const USER_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N8";

function capture(status = 202) {
  const batches: unknown[] = [];
  server.use(
    http.post(`${API}/api/v1/audit/page-views`, async ({ request }) => {
      batches.push(await request.json());
      return status === 202
        ? HttpResponse.json({ success: true, data: { accepted: 1 }, meta: {} }, { status })
        : HttpResponse.json(
            { success: false, error: { code: "VALIDATION_ERROR", message: "x" } },
            { status },
          );
    }),
  );
  return batches;
}

function Viewed({ id }: { id: string }) {
  usePageView("admin.account", "user", id);
  return null;
}

describe("page views", () => {
  it("records the record a screen shows, once per record", async () => {
    setAccessToken("a1");
    const batches = capture();
    const { rerender } = render(<Viewed id={USER_ID} />);
    rerender(<Viewed id={USER_ID} />);
    await flushPageViews();
    expect(batches).toEqual([
      {
        views: [
          expect.objectContaining({
            page: "admin.account",
            resource_type: "user",
            resource_id: USER_ID,
            viewed_at: expect.any(String),
          }),
        ],
      },
    ]);
  });

  it("sends with keepalive when the tab is hidden, so the last views survive closing", async () => {
    const keepalive: boolean[] = [];
    server.use(
      http.post(`${API}/api/v1/audit/page-views`, ({ request }) => {
        keepalive.push(request.keepalive);
        return HttpResponse.json(
          { success: true, data: { accepted: 1 }, meta: {} },
          { status: 202 },
        );
      }),
    );
    recordPageView({ page: "admin.account", resource_type: "user", resource_id: USER_ID });
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    visibility.mockRestore();
    await waitFor(() => expect(keepalive).toEqual([true]));
  });

  it("skips ids the server would refuse", async () => {
    const batches = capture();
    render(<Viewed id="not a valid id!" />);
    await flushPageViews();
    expect(batches).toEqual([]);
  });

  it("keeps views for the next try when the connection drops", async () => {
    setAccessToken("a1");
    server.use(http.post(`${API}/api/v1/audit/page-views`, () => HttpResponse.error()));
    recordPageView({
      page: "admin.organisation",
      resource_type: "organisation",
      resource_id: USER_ID,
    });
    await flushPageViews();

    const batches = capture();
    await flushPageViews();
    await waitFor(() => expect(batches).toHaveLength(1));
  });

  it("drops a batch the server refuses instead of resending it forever", async () => {
    setAccessToken("a1");
    const refused = capture(422);
    recordPageView({
      page: "admin.school_lead",
      resource_type: "school_lead",
      resource_id: USER_ID,
    });
    await flushPageViews();
    expect(refused).toHaveLength(1);
    await flushPageViews();
    expect(refused).toHaveLength(1);
  });
});
