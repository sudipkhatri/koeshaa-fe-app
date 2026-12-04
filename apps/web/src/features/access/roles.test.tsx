import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { API, server } from "@/test/server";

import { AccountStatesScreen } from "@/features/accounts";
import { renderAdmin } from "@/test/admin-test-utils";
import { RolesScreen } from "./RolesScreen";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/admin/roles",
}));

beforeEach(() => push.mockReset());

const ROLE = "01J9Z8Y7X6W5V4T3S2R1Q0P9N3";
const ORG_ROLE = "01J9Z8Y7X6W5V4T3S2R1Q0P9N2";

function ok(data: unknown) {
  return HttpResponse.json({ success: true, data });
}

function role(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    name: "Platform admin",
    account_kind: "staff",
    scope_kind: "platform",
    is_system: true,
    description: "Runs the platform",
    permissions: ["content:read"],
    ...extra,
  };
}

const catalog = [
  { name: "content:read", description: "Read content" },
  { name: "content:manage", description: "Add and change content" },
  { name: "school_students:read", description: "See a school's students" },
];

const bothRoles = [
  role(ROLE),
  role(ORG_ROLE, {
    name: "School teacher",
    account_kind: "member",
    scope_kind: "organisation",
    is_system: false,
    description: "Teaches one school",
    permissions: [],
  }),
];

function mockRoles(roles: unknown[] = bothRoles) {
  server.use(
    http.get(`${API}/api/v1/rbac/roles`, () => ok(roles)),
    http.get(`${API}/api/v1/rbac/permissions`, () => ok(catalog)),
  );
}

describe("admin roles", () => {
  it("lists every role in one table with scope tabs", async () => {
    mockRoles();
    renderAdmin(<RolesScreen />);
    const platform = await screen.findByRole("link", { name: "Platform admin" });
    expect(platform.getAttribute("href")).toBe(`/admin/roles/${ROLE}`);
    expect(screen.getByRole("link", { name: "School teacher" }).getAttribute("href")).toBe(
      `/admin/roles/${ORG_ROLE}`,
    );
    expect(screen.getByText("Built in")).toBeTruthy();
    expect(screen.queryByText("API to be added")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Organisation/ }));
    expect(screen.queryByRole("link", { name: "Platform admin" })).toBeNull();
    expect(screen.getByRole("link", { name: "School teacher" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    expect(screen.getByRole("link", { name: "Platform admin" })).toBeTruthy();
  });

  it("searches roles by name or description", async () => {
    mockRoles();
    renderAdmin(<RolesScreen />);
    const search = await screen.findByPlaceholderText("Search roles");
    fireEvent.change(search, { target: { value: "teaches" } });
    expect(screen.queryByRole("link", { name: "Platform admin" })).toBeNull();
    expect(screen.getByRole("link", { name: "School teacher" })).toBeTruthy();
    fireEvent.change(search, { target: { value: "nobody" } });
    expect(screen.getByText("No role matches your search.")).toBeTruthy();
  });

  it("sorts the table by role name", async () => {
    mockRoles([
      role(ROLE, { name: "Zebra" }),
      role(ORG_ROLE, { name: "Alpha", scope_kind: "organisation", is_system: false }),
    ]);
    renderAdmin(<RolesScreen />);
    await screen.findByRole("link", { name: "Alpha" });
    const names = () =>
      screen
        .getAllByRole("link")
        .map((link) => link.textContent)
        .filter((name) => name === "Alpha" || name === "Zebra");
    expect(names()).toEqual(["Alpha", "Zebra"]);
    fireEvent.click(screen.getByRole("button", { name: "Role" }));
    expect(names()).toEqual(["Zebra", "Alpha"]);
  });

  it("says when there are no roles", async () => {
    mockRoles([]);
    renderAdmin(<RolesScreen />);
    expect(await screen.findByText("Platform roles will show up here.")).toBeTruthy();
  });

  it("says there is no connection when roles cannot load", async () => {
    server.use(http.get(`${API}/api/v1/rbac/roles`, () => HttpResponse.error()));
    renderAdmin(<RolesScreen />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });

  it("says you cannot do this when roles are forbidden", async () => {
    server.use(
      http.get(`${API}/api/v1/rbac/roles`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
    renderAdmin(<RolesScreen />);
    expect(await screen.findByRole("heading", { name: "You cannot do this." })).toBeTruthy();
  });

  it("asks for a name, then keeps it when creating a role has no connection", async () => {
    mockRoles([]);
    let body: unknown;
    server.use(
      http.post(`${API}/api/v1/rbac/roles`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.error();
      }),
    );
    renderAdmin(<RolesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "New role" }));
    expect(screen.getByRole("dialog", { name: "New role" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create role" }));
    expect(await screen.findByText("Enter a name.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Helper" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Helps a school" } });
    fireEvent.click(screen.getByRole("button", { name: "Create role" }));
    await waitFor(() =>
      expect(body).toEqual({
        name: "Helper",
        account_kind: "member",
        scope_kind: "platform",
        description: "Helps a school",
        permissions: [],
      }),
    );
    expect(screen.getByLabelText("Name")).toHaveProperty("value", "Helper");
    expect(screen.getByRole("alert").textContent).toBe("No connection");
  });
});

describe("admin role", () => {
  it("saves the permission set from the catalogue and can discard", async () => {
    mockRoles([role(ROLE, { is_system: false })]);
    let body: unknown;
    server.use(
      http.patch(`${API}/api/v1/rbac/roles/${ROLE}`, async ({ request }) => {
        body = await request.json();
        return ok(
          role(ROLE, {
            is_system: false,
            permissions: ["content:read", "content:manage"],
          }),
        );
      }),
    );
    renderAdmin(<RolesScreen roleId={ROLE} />);
    const panel = await screen.findByRole("dialog", { name: "Platform admin" });
    const write = within(panel).getByRole("checkbox", { name: "Content Manage" });
    const save = within(panel).getByRole("button", { name: "Save permissions" });
    expect(within(panel).getByRole("group", { name: "Content" })).toBeTruthy();
    expect(within(panel).getByRole("group", { name: "School students" })).toBeTruthy();
    expect(within(panel).getByText("1 permissions in 1 areas")).toBeTruthy();
    expect(save).toHaveProperty("disabled", true);
    fireEvent.click(write);
    expect(save).toHaveProperty("disabled", false);
    fireEvent.click(write);
    expect(save).toHaveProperty("disabled", true);
    fireEvent.click(write);
    fireEvent.click(save);
    await waitFor(() =>
      expect(body).toMatchObject({
        description: "Runs the platform",
        permissions: ["content:read", "content:manage"],
      }),
    );
    expect(await within(panel).findByText("Permissions saved.")).toBeTruthy();
  });

  it("closes the panel back to the list", async () => {
    mockRoles();
    renderAdmin(<RolesScreen roleId={ROLE} />);
    const panel = await screen.findByRole("dialog", { name: "Platform admin" });
    expect(screen.getByRole("link", { name: "School teacher" })).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
    expect(push).toHaveBeenCalledWith("/admin/roles");
  });

  it("resizes the panel from the handle", async () => {
    mockRoles();
    renderAdmin(<RolesScreen roleId={ROLE} />);
    const panel = await screen.findByRole("dialog", { name: "Platform admin" });
    const handle = within(panel).getByRole("separator", { name: /Resize panel/ });
    const start = Number(handle.getAttribute("aria-valuenow"));
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(Number(handle.getAttribute("aria-valuenow"))).toBe(start - 48);
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(Number(handle.getAttribute("aria-valuenow"))).toBe(start);
  });

  it("filters permissions by the catalogue text", async () => {
    mockRoles([role(ROLE, { is_system: false })]);
    renderAdmin(<RolesScreen roleId={ROLE} />);
    fireEvent.change(await screen.findByLabelText("Filter permissions"), {
      target: { value: "students" },
    });
    expect(screen.queryByRole("group", { name: "Content" })).toBeNull();
    expect(screen.getByRole("group", { name: "School students" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Filter permissions"), { target: { value: "zzz" } });
    expect(screen.getByText("No permissions match.")).toBeTruthy();
  });

  it("does not let a built-in role be changed or deleted", async () => {
    mockRoles([role(ROLE)]);
    renderAdmin(<RolesScreen roleId={ROLE} />);
    const box = await screen.findByRole("checkbox", { name: "Content Read" });
    expect(box).toHaveProperty("disabled", true);
    expect(
      screen.getAllByText("A built-in role cannot be changed or deleted.").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Save permissions" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.queryByRole("button", { name: "Delete role" })).toBeNull();
  });

  it("selects a whole group at once", async () => {
    mockRoles([role(ROLE, { is_system: false })]);
    renderAdmin(<RolesScreen roleId={ROLE} />);
    const all = await screen.findByRole("button", { name: "Select all Content permissions" });
    expect(screen.getByText("1 of 2")).toBeTruthy();
    fireEvent.click(all);
    expect(screen.getByRole("checkbox", { name: "Content Manage" })).toHaveProperty(
      "checked",
      true,
    );
    expect(screen.getByText("2 of 2")).toBeTruthy();
    expect(screen.getByText("You have unsaved changes")).toBeTruthy();
  });

  it("asks before deleting a custom role, and can cancel", async () => {
    mockRoles([role(ROLE, { is_system: false })]);
    let deleted = false;
    server.use(
      http.delete(`${API}/api/v1/rbac/roles/${ROLE}`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderAdmin(<RolesScreen roleId={ROLE} />);
    fireEvent.click(await screen.findByRole("button", { name: "Delete role" }));
    const dialog = screen.getByRole("dialog", { name: "Delete this role?" });
    expect(within(dialog).getByText(/Everyone holding Platform admin loses it/)).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Delete this role?" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Platform admin" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete role" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete this role?" })).getByRole("button", {
        name: "Cancel",
      }),
    );
    expect(screen.queryByRole("dialog", { name: "Delete this role?" })).toBeNull();
    expect(deleted).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Delete role" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete this role?" })).getByRole("button", {
        name: "Delete role",
      }),
    );
    await waitFor(() => expect(deleted).toBe(true));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/roles"));
  });

  it("says when the role is not in the list", async () => {
    mockRoles([role(ROLE)]);
    renderAdmin(<RolesScreen roleId={ORG_ROLE} />);
    expect(await screen.findByText(/That role is not in the list/)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says there is no connection when the role cannot load", async () => {
    mockRoles();
    server.use(http.get(`${API}/api/v1/rbac/roles`, () => HttpResponse.error()));
    renderAdmin(<RolesScreen roleId={ROLE} />);
    expect(await screen.findByRole("heading", { name: "No connection" })).toBeTruthy();
  });
});

describe("admin account states", () => {
  it("shows what a pause and a closure mean", () => {
    renderAdmin(<AccountStatesScreen />);
    expect(screen.getByRole("heading", { name: "When an account is not active" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Someone stopped this account signing in" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Let this account sign in again" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Stop the closure" })).toBeTruthy();
  });
});
