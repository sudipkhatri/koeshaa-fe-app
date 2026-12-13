import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { useRebuildProgress } from "./account-detail-api";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("rebuild progress", () => {
  it("posts to the admin rebuild endpoint", async () => {
    const calls: string[] = [];
    server.use(
      http.post(`${API}/api/v1/admin/users/:userId/rebuild-progress`, ({ params }) => {
        calls.push(String(params.userId));
        return HttpResponse.json({ success: true, data: { queued: true } }, { status: 202 });
      }),
    );
    const { result } = renderHook(() => useRebuildProgress("01USER"), {
      wrapper: ({ children }) => wrap(children),
    });
    await result.current.mutateAsync();
    expect(calls).toEqual(["01USER"]);
  });
});
