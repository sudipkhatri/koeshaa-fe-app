import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { useToasts } from "@/lib/toast";
import { API, server } from "@/test/server";

import { LEAD_ID, page, renderAdmin } from "@/test/admin-test-utils";
import { AccountsScreen } from "./AccountsScreen";
import { useAccountsTableStore } from "./accounts-table-store";

const LIST = `${API}/api/v1/users`;
const DUPLICATES = `${API}/api/v1/users/duplicates`;
const OTHER_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N7";

function user(id: string, name: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    account_kind: "member",
    status: "active",
    name,
    date_of_birth: null,
    dob_source: null,
    source: "admin",
    locale: "en",
    mfa_required: false,
    under_13: null,
    identifiers: [{ id: OTHER_ID, kind: "phone", value: "+9779800000002", verified_at: null }],
    created_at: "2026-01-01T00:00:00Z",
    purge_after: null,
    ...extra,
  };
}

function mockLists() {
  server.use(
    http.get(DUPLICATES, () => page([])),
    http.get(LIST, () => page([user(LEAD_ID, "Sita Shrestha")])),
  );
}

describe("admin accounts", () => {
  beforeEach(() => useAccountsTableStore.getState().reset());

  it("lists accounts with sign-in, kind and status badges", async () => {
    server.use(
      http.get(DUPLICATES, () => page([{ id: OTHER_ID }], "more")),
      http.get(LIST, () =>
        page([
          user(LEAD_ID, "Sita Shrestha"),
          user(OTHER_ID, "Deepa Shrestha", {
            status: "closing",
            purge_after: "2026-12-13T03:00:00Z",
            identifiers: [{ id: LEAD_ID, kind: "username", value: "asha2069", verified_at: null }],
          }),
        ]),
      ),
    );
    renderAdmin(<AccountsScreen />);
    const link = await screen.findByRole("link", { name: "Sita Shrestha" });
    expect(link.getAttribute("href")).toBe(`/admin/accounts/${LEAD_ID}`);
    expect(screen.getByText("+977 9800000002")).toBeTruthy();
    expect(screen.getByText("asha2069")).toBeTruthy();
    expect(screen.getAllByText("Member").length).toBeGreaterThan(0);
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText(/Closing · \d+ days left/)).toBeTruthy();
    expect(screen.queryByText("API to be added")).toBeNull();
    expect(screen.getByRole("link", { name: /Duplicates/ }).textContent).toContain("1+");
  });

  it("searches as you type: a phone exactly, other text by name", async () => {
    const seen: string[] = [];
    server.use(
      http.get(DUPLICATES, () => page([])),
      http.get(LIST, ({ request }) => {
        const url = new URL(request.url);
        seen.push(
          [
            url.searchParams.get("identifier_kind") ?? "",
            url.searchParams.get("identifier") ?? "",
            url.searchParams.get("name") ?? "",
            url.searchParams.get("account_kind") ?? "",
          ].join("|"),
        );
        return page([user(LEAD_ID, "Sita Shrestha")]);
      }),
    );
    renderAdmin(<AccountsScreen />);
    expect(await screen.findByRole("link", { name: "Sita Shrestha" })).toBeTruthy();
    const search = screen.getByLabelText("Search by name, phone or email");
    fireEvent.change(search, { target: { value: "9800000002" } });
    await waitFor(() => expect(seen.at(-1)).toBe("phone|+9779800000002||"));
    fireEvent.change(search, { target: { value: "Sita" } });
    await waitFor(() => expect(seen.at(-1)).toBe("||Sita|"));
    fireEvent.click(screen.getByRole("button", { name: "Filter Kind" }));
    const kind = screen.getByRole("dialog", { name: "Filter Kind" });
    fireEvent.click(within(kind).getByRole("checkbox", { name: "Staff" }));
    expect(screen.queryByRole("link", { name: "Sita Shrestha" })).toBeNull();
    fireEvent.click(within(kind).getByRole("checkbox", { name: "Staff" }));
    expect(screen.getByRole("link", { name: "Sita Shrestha" })).toBeTruthy();
  });

  it("treats text that is not a phone or email as a name", async () => {
    mockLists();
    renderAdmin(<AccountsScreen />);
    expect(await screen.findByRole("link", { name: "Sita Shrestha" })).toBeTruthy();
    const search = screen.getByLabelText("Search by name, phone or email");
    fireEvent.change(search, { target: { value: "123" } });
    expect(search).toHaveProperty("value", "123");
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
  });

  it("sorts the current page by name", async () => {
    server.use(
      http.get(DUPLICATES, () => page([])),
      http.get(LIST, () =>
        page([
          user(LEAD_ID, "Sita Shrestha", { created_at: "2026-02-01T00:00:00Z" }),
          user(OTHER_ID, "Asha Shrestha", { created_at: "2026-01-01T00:00:00Z" }),
        ]),
      ),
    );
    renderAdmin(<AccountsScreen />);
    expect(await screen.findByRole("link", { name: "Sita Shrestha" })).toBeTruthy();
    const names = () =>
      screen.getAllByRole("link", { name: /Shrestha/ }).map((link) => link.textContent);
    expect(names()).toEqual(["Sita Shrestha", "Asha Shrestha"]);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual(["Asha Shrestha", "Sita Shrestha"]);
  });

  it("creates an account from a name and a phone", async () => {
    let body: unknown = null;
    mockLists();
    server.use(
      http.post(LIST, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          success: true,
          data: user(LEAD_ID, "Sita Shrestha"),
        });
      }),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Create an account" }));
    const panel = screen.getByRole("dialog", { name: "Create an account" });
    if (!panel) throw new Error("Create account panel is missing");
    const form = within(panel);
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Sita Shrestha" } });
    fireEvent.change(form.getByLabelText("Phone number"), { target: { value: "9800000002" } });
    fireEvent.click(form.getByRole("button", { name: "Create an account" }));
    await waitFor(() =>
      expect(body).toEqual({
        account_kind: "member",
        name: "Sita Shrestha",
        default_role: null,
        date_of_birth: null,
        identifiers: [{ kind: "phone", value: "+9779800000002", verified: false }],
        locale: "ne",
      }),
    );
    expect(await screen.findByRole("link", { name: "Created Sita Shrestha." })).toBeTruthy();
  });

  it("creates a student with a date of birth and two sign-ins", async () => {
    mockLists();
    let body: unknown;
    server.use(
      http.post(LIST, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: user(LEAD_ID, "Sita Shrestha") });
      }),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Create an account" }));
    const form = within(screen.getByRole("dialog", { name: "Create an account" }));
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Sita Shrestha" } });
    fireEvent.click(form.getByRole("button", { name: /Role/ }));
    fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: "Student" }));
    fireEvent.change(form.getByLabelText("Phone number"), { target: { value: "9800000002" } });
    fireEvent.click(form.getByRole("button", { name: "Create an account" }));
    expect(await form.findByText(/Students need a date of birth/)).toBeTruthy();
    fireEvent.change(form.getByLabelText(/Date of birth/), { target: { value: "2014-05-01" } });
    fireEvent.click(form.getByRole("button", { name: "Add another sign-in" }));
    fireEvent.change(form.getByLabelText("Email"), {
      target: { value: "sita@example.com" },
    });
    fireEvent.click(form.getAllByLabelText("Verified")[1]!);
    fireEvent.click(form.getByRole("button", { name: "Create an account" }));
    await waitFor(() =>
      expect(body).toEqual({
        account_kind: "member",
        name: "Sita Shrestha",
        default_role: "student",
        date_of_birth: "2014-05-01",
        identifiers: [
          { kind: "phone", value: "+9779800000002", verified: false },
          { kind: "email", value: "sita@example.com", verified: true },
        ],
        locale: "ne",
      }),
    );
  });

  it("keeps the new account when creating fails offline", async () => {
    mockLists();
    server.use(http.post(LIST, () => HttpResponse.error()));
    renderAdmin(<AccountsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "Create an account" }));
    const panel = screen.getByRole("dialog", { name: "Create an account" });
    if (!panel) throw new Error("Create account panel is missing");
    const form = within(panel);
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Sita Shrestha" } });
    fireEvent.change(form.getByLabelText("Phone number"), { target: { value: "9800000002" } });
    fireEvent.click(form.getByRole("button", { name: "Create an account" }));
    expect((await within(panel).findByRole("alert")).textContent).toBe("No connection");
    expect(form.getByLabelText("Name")).toHaveProperty("value", "Sita Shrestha");
  });

  it("says there is no connection when accounts cannot load", async () => {
    server.use(
      http.get(DUPLICATES, () => page([])),
      http.get(LIST, () => HttpResponse.error()),
    );
    renderAdmin(<AccountsScreen />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("says the list is not allowed", async () => {
    server.use(
      http.get(DUPLICATES, () => page([])),
      http.get(LIST, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderAdmin(<AccountsScreen />);
    expect(await screen.findByRole("heading", { name: "Access denied" })).toBeTruthy();
  });
});

describe("account actions", () => {
  const SESSIONS_END = `${API}/api/v1/users/:userId/sessions/end`;
  const MFA_RESET = `${API}/api/v1/users/:userId/mfa/reset`;
  const RESUME = `${API}/api/v1/users/:userId/resume`;
  const ok = () => HttpResponse.json({ success: true, data: null, meta: {} });

  beforeEach(() => {
    useAccountsTableStore.getState().reset();
    useToasts.setState({ toasts: [] });
  });

  function serveTwoAccounts() {
    server.use(
      http.get(DUPLICATES, () => page([])),
      http.get(LIST, () =>
        page([
          user(LEAD_ID, "Sita Shrestha"),
          user(OTHER_ID, "Deepa Shrestha", { status: "paused" }),
        ]),
      ),
    );
  }

  async function openRowMenu(name: string) {
    fireEvent.click(await screen.findByRole("button", { name: `Actions for ${name}` }));
    return screen.getByRole("menu");
  }

  it("asks before signing every selected account out, then signs them out", async () => {
    serveTwoAccounts();
    const ended: string[] = [];
    server.use(
      http.post(SESSIONS_END, ({ params }) => {
        ended.push(String(params.userId));
        return ok();
      }),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select all rows" }));
    fireEvent.click(
      within(screen.getByRole("toolbar", { name: "Actions for the selected rows" })).getByRole(
        "button",
        {
          name: "Sign out everywhere",
        },
      ),
    );

    const dialog = screen.getByRole("dialog", { name: "Sign out everywhere" });
    expect(within(dialog).getByText(/Accounts affected: 2\./)).toBeTruthy();
    expect(ended).toEqual([]);

    fireEvent.click(within(dialog).getByRole("button", { name: "Sign out everywhere" }));
    await waitFor(() => expect(ended).toEqual([LEAD_ID, OTHER_ID]));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sends nothing when a row's two-step reset is cancelled", async () => {
    serveTwoAccounts();
    let resets = 0;
    server.use(
      http.post(MFA_RESET, () => {
        resets += 1;
        return ok();
      }),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(
      within(await openRowMenu("Sita Shrestha")).getByRole("menuitem", {
        name: "Reset two-step sign-in",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Reset two-step sign-in" });
    expect(within(dialog).getByText(/Accounts affected: 1\./)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(resets).toBe(0);
  });

  it("resumes a paused account straight away", async () => {
    serveTwoAccounts();
    const resumed: string[] = [];
    server.use(
      http.post(RESUME, ({ params }) => {
        resumed.push(String(params.userId));
        return ok();
      }),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(
      within(await openRowMenu("Deepa Shrestha")).getByRole("menuitem", { name: "Resume" }),
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(resumed).toEqual([OTHER_ID]));
  });

  it("shows a failure toast when a confirmed action fails", async () => {
    serveTwoAccounts();
    server.use(
      http.post(SESSIONS_END, () =>
        HttpResponse.json({ error: { code: "HTTP_500", message: "boom" } }, { status: 500 }),
      ),
    );
    renderAdmin(<AccountsScreen />);
    fireEvent.click(
      within(await openRowMenu("Sita Shrestha")).getByRole("menuitem", {
        name: "Sign out everywhere",
      }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Sign out everywhere" }),
    );

    await waitFor(() =>
      expect(useToasts.getState().toasts.map((item) => item.title)).toContain(
        "Sign out everywhere did not finish",
      ),
    );
  });
});
