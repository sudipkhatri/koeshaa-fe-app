import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { useCreateContentImport, useDeleteBlock } from "./content-edit-api";
import { useSubmitChange as useSubmitChangeFromChanges } from "./content-changes-api";
import { useSubmitReview } from "./content-reviews-api";
import { useArchiveActivity, useReorderSection, useSetActivityVisibility } from "./activities-api";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("content edit and activity hooks", () => {
  it("deletes a block", async () => {
    const calls: string[] = [];
    server.use(
      http.delete(`${API}/api/v1/content/blocks/:id`, ({ params }) => {
        calls.push(String(params.id));
        return HttpResponse.json({ success: true, data: null });
      }),
    );
    const { result } = renderHook(() => useDeleteBlock(), {
      wrapper: ({ children }) => wrap(children),
    });
    await result.current.mutateAsync("01BLOCK");
    expect(calls).toEqual(["01BLOCK"]);
  });

  it("queues a chapter import", async () => {
    server.use(
      http.post(`${API}/api/v1/content/imports`, async ({ request }) => {
        const body = await request.json();
        expect(body).toEqual({ subject_id: "01SUB", file_id: "01FILE" });
        return HttpResponse.json(
          {
            success: true,
            data: {
              id: "01IMP",
              subject_id: "01SUB",
              chapter_key: "ch1",
              status: "queued",
              attempts: 0,
              report: { errors_truncated: false, topics_total: 0, topics_done: 0 },
              created_at: "2026-01-01T00:00:00Z",
              started_at: null,
              finished_at: null,
            },
          },
          { status: 202 },
        );
      }),
    );
    const { result } = renderHook(() => useCreateContentImport(), {
      wrapper: ({ children }) => wrap(children),
    });
    const created = await result.current.mutateAsync({ subject_id: "01SUB", file_id: "01FILE" });
    expect(created.id).toBe("01IMP");
  });

  it("submits a change and a review", async () => {
    const calls: string[] = [];
    server.use(
      http.post(`${API}/api/v1/content/changes/:id/submit`, ({ params }) => {
        calls.push(`change:${params.id}`);
        return HttpResponse.json({
          success: true,
          data: {
            id: String(params.id),
            entity_type: "topic",
            entity_id: "01T",
            status: "in_review",
            author_id: "01A",
            proposed: {},
            current: null,
            notes: null,
            created_at: "2026-01-01T00:00:00Z",
          },
        });
      }),
      http.post(`${API}/api/v1/content/reviews/:id/submit`, ({ params }) => {
        calls.push(`review:${params.id}`);
        return HttpResponse.json({ success: true, data: { id: String(params.id) } });
      }),
    );
    const change = renderHook(() => useSubmitChangeFromChanges(), {
      wrapper: ({ children }) => wrap(children),
    });
    const review = renderHook(() => useSubmitReview(), {
      wrapper: ({ children }) => wrap(children),
    });
    await change.result.current.mutateAsync("01CHG");
    await review.result.current.mutateAsync("01REV");
    expect(calls).toEqual(["change:01CHG", "review:01REV"]);
  });

  it("archives and reorders activities", async () => {
    const calls: string[] = [];
    server.use(
      http.post(`${API}/api/v1/activities/:id/archive`, ({ params }) => {
        calls.push(`archive:${params.id}`);
        return HttpResponse.json({
          success: true,
          data: {
            id: String(params.id),
            course_id: "01COURSE",
            section_id: "01SEC",
            activity_type: "tip",
            position: 1,
            title: "Tip",
            visible: false,
            archived_at: "2026-01-01T00:00:00Z",
          },
        });
      }),
      http.put(`${API}/api/v1/activities/:id/visibility`, async ({ params, request }) => {
        calls.push(`vis:${params.id}:${JSON.stringify(await request.json())}`);
        return HttpResponse.json({
          success: true,
          data: {
            id: String(params.id),
            course_id: "01COURSE",
            section_id: "01SEC",
            activity_type: "tip",
            position: 1,
            title: "Tip",
            visible: true,
            archived_at: null,
          },
        });
      }),
      http.put(`${API}/api/v1/activities/sections/:id/order`, async ({ params, request }) => {
        calls.push(`order:${params.id}:${JSON.stringify(await request.json())}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const archive = renderHook(() => useArchiveActivity("01ACT"), {
      wrapper: ({ children }) => wrap(children),
    });
    const visibility = renderHook(() => useSetActivityVisibility("01ACT"), {
      wrapper: ({ children }) => wrap(children),
    });
    const order = renderHook(() => useReorderSection("01SEC"), {
      wrapper: ({ children }) => wrap(children),
    });
    await archive.result.current.mutateAsync();
    await visibility.result.current.mutateAsync({ visible: true });
    await order.result.current.mutateAsync({ activity_ids: ["01ACT", "02ACT"] });
    expect(calls).toEqual([
      "archive:01ACT",
      'vis:01ACT:{"visible":true}',
      'order:01SEC:{"activity_ids":["01ACT","02ACT"]}',
    ]);
  });
});
