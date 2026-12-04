import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";
import { LinkParentForm } from "./LinkParentForm";

const STUDENT = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";
const PARENT = "01J9Z8Y7X6W5V4T3S2R1Q0P9N7";
const USERS = `${API}/api/v1/users`;

function found(people: { id: string; name: string }[]) {
  return HttpResponse.json({
    success: true,
    data: people.map((item) => ({
      ...item,
      account_kind: "member",
      status: "active",
      date_of_birth: null,
      dob_source: null,
      source: "self",
      locale: "ne",
      mfa_required: false,
      must_change_password: false,
      under_13: false,
      identifiers: [],
      created_at: "2026-01-02T04:15:00Z",
      purge_after: null,
    })),
    meta: { pagination: { limit: 1, next_cursor: null, has_more: false } },
  });
}

function search(value: string) {
  fireEvent.change(screen.getByLabelText("Parent's phone, email or username"), {
    target: { value },
  });
  fireEvent.click(screen.getByRole("button", { name: "Find" }));
}

describe("link a parent", () => {
  it("finds the parent by phone and links them with the chosen relationship", async () => {
    const queries: Record<string, string>[] = [];
    let body: unknown;
    const onDone = vi.fn();
    server.use(
      http.get(USERS, ({ request }) => {
        queries.push(Object.fromEntries(new URL(request.url).searchParams));
        return found([{ id: PARENT, name: "Sita Shrestha" }]);
      }),
      http.post(`${USERS}/:userId/guardianships`, async ({ params, request }) => {
        expect(params.userId).toBe(STUDENT);
        body = await request.json();
        return HttpResponse.json({ success: true, data: {} }, { status: 201 });
      }),
    );
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={onDone} />);
    search("9800000031");

    expect(await screen.findByText("Link Sita Shrestha as")).toBeTruthy();
    expect(queries[0]).toMatchObject({
      identifier_kind: "phone",
      identifier: "+9779800000031",
      limit: "1",
    });
    fireEvent.click(screen.getByLabelText("Relationship"));
    fireEvent.click(await screen.findByRole("option", { name: "Father" }));
    fireEvent.click(screen.getByRole("button", { name: "Link parent" }));

    await waitFor(() => expect(body).toEqual({ parent_id: PARENT, relationship: "father" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("asks for a usable identifier before searching", () => {
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={vi.fn()} />);
    search("a b");
    expect(screen.getByText("Enter a phone number, email or username.")).toBeTruthy();
  });

  it("says when nobody has that identifier", async () => {
    server.use(http.get(USERS, () => found([])));
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={vi.fn()} />);
    search("sita@example.com");
    expect(await screen.findByText("No account has that phone, email or username.")).toBeTruthy();
  });

  it("will not link the student to themselves", async () => {
    server.use(http.get(USERS, () => found([{ id: STUDENT, name: "Asha Shrestha" }])));
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={vi.fn()} />);
    search("asha2069");
    expect(
      await screen.findByText("That is this account. Find the parent's account instead."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Link parent" })).toBeNull();
  });

  it("shows the server's refusal by its code and keeps the form open", async () => {
    const onDone = vi.fn();
    server.use(
      http.get(USERS, () => found([{ id: PARENT, name: "Sita Shrestha" }])),
      http.post(`${USERS}/:userId/guardianships`, () =>
        HttpResponse.json(
          { success: false, error: { code: "FORBIDDEN", message: "not for display" } },
          { status: 403 },
        ),
      ),
    );
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={onDone} />);
    search("asha.parent");
    fireEvent.click(await screen.findByRole("button", { name: "Link parent" }));

    expect((await screen.findByRole("alert")).textContent).toBe("You cannot do this.");
    expect(screen.queryByText("not for display")).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("says there is no connection when the search cannot reach the server", async () => {
    server.use(http.get(USERS, () => HttpResponse.error()));
    renderAdmin(<LinkParentForm userId={STUDENT} onDone={vi.fn()} />);
    search("asha.parent");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No connection. Check your internet and try again.",
    );
  });
});
