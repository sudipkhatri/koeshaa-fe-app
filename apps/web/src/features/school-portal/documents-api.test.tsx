import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { useDocument, useRequestDocument } from "./documents-api";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("documents", () => {
  it("requests and polls a document", async () => {
    server.use(
      http.post(`${API}/api/v1/documents`, async ({ request }) => {
        expect(await request.json()).toEqual({
          kind: "class_roll",
          params: { organisation_id: "01ORG" },
        });
        return HttpResponse.json({
          success: true,
          data: {
            id: "01DOC",
            kind: "class_roll",
            format: "pdf",
            status: "queued",
            file_id: null,
            error_code: null,
            created_at: "2026-01-01T00:00:00Z",
            completed_at: null,
          },
        });
      }),
      http.get(`${API}/api/v1/documents/:id`, () =>
        HttpResponse.json({
          success: true,
          data: {
            id: "01DOC",
            kind: "class_roll",
            format: "pdf",
            status: "ready",
            file_id: "01FILE",
            error_code: null,
            created_at: "2026-01-01T00:00:00Z",
            completed_at: "2026-01-01T00:01:00Z",
          },
        }),
      ),
    );
    const create = renderHook(() => useRequestDocument(), {
      wrapper: ({ children }) => wrap(children),
    });
    const created = await create.result.current.mutateAsync({
      kind: "class_roll",
      params: { organisation_id: "01ORG" },
    });
    expect(created.id).toBe("01DOC");
    const read = renderHook(() => useDocument("01DOC", true), {
      wrapper: ({ children }) => wrap(children),
    });
    await waitFor(() => expect(read.result.current.data?.status).toBe("ready"));
  });
});
