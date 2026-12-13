import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LocaleProvider } from "@/lib/locale";
import { setAccessToken } from "@/lib/session";
import { API, server } from "@/test/server";

import { OrganisationScreen } from "./OrganisationScreen";
import { currentContract } from "./organisation-seats-api";

const ORG_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N8";
const YEAR_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N9";
const YEAR_OTHER = "01J9Z8Y7X6W5V4T3S2R1Q0P9NA";
const USER_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9NB";

async function openTab(name: string) {
  fireEvent.click(await screen.findByRole("tab", { name }));
}

function renderSchools(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <LocaleProvider>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </LocaleProvider>,
  );
}

function organisation(name: string) {
  return {
    id: ORG_ID,
    name,
    kind: "school",
    status: "active",
    vat_registered: false,
    created_at: "2026-01-01T00:00:00Z",
  };
}

function seatsSummary(used = 2, seats = 50) {
  return {
    academic_year: { id: YEAR_ID, label: "2082" },
    seats,
    used,
    free: seats - used,
    ends_on: "2026-04-13",
  };
}

function student(name: string) {
  return {
    user_id: USER_ID,
    enrollment_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9NC",
    name,
    grade_level_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9ND",
    grade_level: "Class 10",
    section: "A",
    added_at: "2026-02-01T00:00:00Z",
  };
}

function stubSchoolApis() {
  server.use(
    http.get(`${API}/api/v1/me/schools`, () => HttpResponse.json({ success: true, data: [] })),
    http.get(`${API}/api/v1/organisations/:id/members`, () =>
      HttpResponse.json({
        success: true,
        data: [],
        meta: { pagination: { limit: 20, next_cursor: null, has_more: false } },
      }),
    ),
    http.get(`${API}/api/v1/organisations/:id`, () =>
      HttpResponse.json({ success: true, data: organisation("Shree School") }),
    ),
    http.get(`${API}/api/v1/organisations/:id/seats`, () =>
      HttpResponse.json({ success: true, data: seatsSummary() }),
    ),
    http.get(`${API}/api/v1/organisations/:id/contracts`, () =>
      HttpResponse.json({
        success: true,
        data: [
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9NE",
            organisation_id: ORG_ID,
            academic_year_id: YEAR_ID,
            seats: 50,
            used: 2,
            free: 48,
            price_per_seat_paisa: 150_000,
            status: "active",
            created_at: "2026-01-15T00:00:00Z",
            ends_on: "2026-04-13",
          },
        ],
      }),
    ),
    http.get(`${API}/api/v1/organisations/:id/students`, ({ request }) => {
      const q = new URL(request.url).searchParams.get("q");
      const rows =
        q && !student("Sabina Khadka").name.toLowerCase().includes(q.toLowerCase())
          ? []
          : [student("Sabina Khadka")];
      return HttpResponse.json({
        success: true,
        data: { students: rows, seats: seatsSummary(rows.length ? 2 : 0) },
        meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
      });
    }),
    http.get(`${API}/api/v1/curriculum/academic-years`, () =>
      HttpResponse.json({
        success: true,
        data: [
          {
            id: YEAR_ID,
            label: "2082",
            starts_on: "2025-04-14",
            ends_on: "2026-04-13",
            is_current: true,
            state: "live",
          },
        ],
      }),
    ),
  );
}

describe("organisation seats and students", () => {
  beforeEach(() => {
    setAccessToken("access-1");
    stubSchoolApis();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows seats held, price and listed students from the API", async () => {
    renderSchools(<OrganisationScreen organisationId={ORG_ID} />);
    await openTab("Students");
    expect(await screen.findByText("Sabina Khadka")).toBeTruthy();
    expect(screen.getByText("Listed").closest("div")?.textContent).toContain("2");
    await openTab("Contract and seats");
    expect(await screen.findByText(/of 50/)).toBeTruthy();
    const contract = screen.getByRole("heading", { name: "Contract and seats" }).closest("section");
    expect(contract?.textContent).toContain("2082");
  });

  it("records a new seat contract from Add seats", async () => {
    let body:
      | {
          academic_year_id?: string;
          seats?: number;
          price_per_seat_paisa?: number;
        }
      | undefined;
    server.use(
      http.post(`${API}/api/v1/organisations/:id/contracts`, async ({ request }) => {
        body = (await request.json()) as typeof body;
        return HttpResponse.json(
          {
            success: true,
            data: {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9NF",
              organisation_id: ORG_ID,
              academic_year_id: YEAR_ID,
              seats: body?.seats ?? 10,
              used: 0,
              free: body?.seats ?? 10,
              price_per_seat_paisa: body?.price_per_seat_paisa ?? 0,
              status: "active",
              created_at: "2026-03-01T00:00:00Z",
              ends_on: "2026-04-13",
            },
          },
          { status: 201 },
        );
      }),
    );
    renderSchools(<OrganisationScreen organisationId={ORG_ID} />);
    await openTab("Contract and seats");
    fireEvent.click(await screen.findByRole("button", { name: "Add seats" }));
    const form = await screen.findByRole("form", { name: "Add seats" });
    fireEvent.change(screen.getByLabelText("Seats"), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText("Price per seat (NPR)"), {
      target: { value: "1200" },
    });
    fireEvent.submit(form);
    await waitFor(() =>
      expect(body).toMatchObject({
        academic_year_id: YEAR_ID,
        seats: 25,
        price_per_seat_paisa: 120_000,
      }),
    );
  });

  it("keeps typed seat values when the network fails", async () => {
    server.use(http.post(`${API}/api/v1/organisations/:id/contracts`, () => HttpResponse.error()));
    renderSchools(<OrganisationScreen organisationId={ORG_ID} />);
    await openTab("Contract and seats");
    fireEvent.click(await screen.findByRole("button", { name: "Add seats" }));
    const form = await screen.findByRole("form", { name: "Add seats" });
    fireEvent.change(screen.getByLabelText("Seats"), { target: { value: "12" } });
    fireEvent.submit(form);
    expect(await screen.findByRole("button", { name: "No connection" })).toBeTruthy();
    expect((screen.getByLabelText("Seats") as HTMLInputElement).value).toBe("12");
  });

  it("debounces student search before calling the API", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const queries: string[] = [];
    server.use(
      http.get(`${API}/api/v1/organisations/:id/students`, ({ request }) => {
        queries.push(new URL(request.url).searchParams.get("q") ?? "");
        return HttpResponse.json({
          success: true,
          data: { students: [student("Sabina Khadka")], seats: seatsSummary() },
          meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
        });
      }),
    );
    renderSchools(<OrganisationScreen organisationId={ORG_ID} />);
    await openTab("Students");
    await screen.findByText("Sabina Khadka");
    const search = screen.getByLabelText("Search students");
    fireEvent.change(search, { target: { value: "Sa" } });
    fireEvent.change(search, { target: { value: "Sab" } });
    expect(queries.filter(Boolean)).toHaveLength(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    await waitFor(() => expect(queries).toContain("Sab"));
  });

  it("shows empty search when no student matches", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderSchools(<OrganisationScreen organisationId={ORG_ID} />);
    await openTab("Students");
    await screen.findByText("Sabina Khadka");
    fireEvent.change(screen.getByLabelText("Search students"), {
      target: { value: "zzzz" },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(await screen.findByText("Try a different name.")).toBeTruthy();
  });
});

describe("currentContract", () => {
  it("prefers the contract for the seats academic year", () => {
    const contracts = [
      {
        id: "1",
        organisation_id: ORG_ID,
        academic_year_id: YEAR_OTHER,
        seats: 10,
        used: 0,
        free: 10,
        price_per_seat_paisa: 100,
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
        ends_on: "2027-04-13",
      },
      {
        id: "2",
        organisation_id: ORG_ID,
        academic_year_id: YEAR_ID,
        seats: 50,
        used: 2,
        free: 48,
        price_per_seat_paisa: 200,
        status: "active",
        created_at: "2026-01-02T00:00:00Z",
        ends_on: "2026-04-13",
      },
    ];
    expect(currentContract(contracts, YEAR_ID)?.id).toBe("2");
    expect(currentContract(contracts, null)?.id).toBe("1");
  });
});
