import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import {
  useCatalogRestDays,
  useCreateFinalExam,
  useCreateRestDay,
  useDeleteFinalExam,
  useDeleteRestDay,
} from "./curriculum-calendar-api";

function wrap(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("curriculum calendar", () => {
  it("lists catalog rest days and creates festival and exam ranges", async () => {
    const posts: unknown[] = [];
    server.use(
      http.get(`${API}/api/v1/catalog/academic-years/:yearId/rest-days`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              kind: "festival",
              name: "Dashain",
              grade_level_id: null,
              starts_on: "2026-10-01",
              ends_on: "2026-10-10",
            },
          ],
        }),
      ),
      http.post(`${API}/api/v1/curriculum/rest-days`, async ({ request }) => {
        posts.push(await request.json());
        return HttpResponse.json({
          success: true,
          data: {
            id: "01REST",
            academic_year_id: "01YEAR",
            grade_level_id: null,
            starts_on: "2026-10-01",
            ends_on: "2026-10-10",
            name: "Dashain",
          },
        });
      }),
      http.post(`${API}/api/v1/curriculum/final-exams`, async ({ request }) => {
        posts.push(await request.json());
        return HttpResponse.json({
          success: true,
          data: {
            id: "01EXAM",
            academic_year_id: "01YEAR",
            grade_level_id: "01GRADE",
            starts_on: "2027-03-01",
            ends_on: "2027-03-15",
          },
        });
      }),
      http.delete(`${API}/api/v1/curriculum/rest-days/:id`, ({ params }) => {
        posts.push(`del-rest:${params.id}`);
        return HttpResponse.json({ success: true, data: null });
      }),
      http.delete(`${API}/api/v1/curriculum/final-exams/:id`, ({ params }) => {
        posts.push(`del-exam:${params.id}`);
        return HttpResponse.json({ success: true, data: null });
      }),
    );

    const list = renderHook(() => useCatalogRestDays("01YEAR"), {
      wrapper: ({ children }) => wrap(children),
    });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(list.result.current.data?.[0]?.name).toBe("Dashain");

    const createRest = renderHook(() => useCreateRestDay(), {
      wrapper: ({ children }) => wrap(children),
    });
    const createExam = renderHook(() => useCreateFinalExam(), {
      wrapper: ({ children }) => wrap(children),
    });
    const delRest = renderHook(() => useDeleteRestDay(), {
      wrapper: ({ children }) => wrap(children),
    });
    const delExam = renderHook(() => useDeleteFinalExam(), {
      wrapper: ({ children }) => wrap(children),
    });

    await createRest.result.current.mutateAsync({
      academic_year_id: "01YEAR",
      name: "Dashain",
      starts_on: "2026-10-01",
      ends_on: "2026-10-10",
      grade_level_id: null,
    });
    await createExam.result.current.mutateAsync({
      academic_year_id: "01YEAR",
      grade_level_id: "01GRADE",
      starts_on: "2027-03-01",
      ends_on: "2027-03-15",
    });
    await delRest.result.current.mutateAsync("01REST");
    await delExam.result.current.mutateAsync("01EXAM");
    expect(posts).toHaveLength(4);
  });
});
