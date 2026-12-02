import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { usePrimaryRole } from "./shell-api";

const USER = "01J9Z8Y7X6W5V4T3S2R1Q0P9N8";

function wrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("usePrimaryRole", () => {
  it("shows no role, without an error, when the person cannot read access", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () => {
        calls += 1;
        return HttpResponse.json(
          { success: false, error: { code: "FORBIDDEN", message: "no" } },
          { status: 403 },
        );
      }),
    );
    const client = new QueryClient();
    const first = renderHook(() => usePrimaryRole(USER), { wrapper: wrapper(client) });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    expect(first.result.current.data).toBeNull();
    first.unmount();

    const again = renderHook(() => usePrimaryRole(USER), { wrapper: wrapper(client) });
    expect(again.result.current.data).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls).toBe(1);
  });

  it("returns the first platform role", async () => {
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        HttpResponse.json({
          success: true,
          data: {
            user_id: USER,
            account_kind: "staff",
            status: "active",
            roles: [
              { id: "a1", role: "school_admin", scope_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9O1" },
              { id: "a2", role: "content_editor", scope_id: null },
            ],
            direct_permissions: [],
            effective_platform: [],
            effective_by_organisation: {},
          },
        }),
      ),
    );
    const { result } = renderHook(() => usePrimaryRole(USER), {
      wrapper: wrapper(new QueryClient()),
    });
    await waitFor(() => expect(result.current.data).toBe("content_editor"));
  });
});
