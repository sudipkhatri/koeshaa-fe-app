import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";
import { API, server } from "@/test/server";

import { AdminNav } from "./AdminNav";
import { AdminShellContext } from "@/components/admin/admin-shell";

const USER = "01J9Z8Y7X6W5V4T3S2R1Q0P9N7";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

function meOk(accountKind: "staff" | "member" = "staff") {
  return HttpResponse.json({
    success: true,
    data: {
      user: {
        id: USER,
        account_kind: accountKind,
        status: "active",
        name: "Nirmala",
        date_of_birth: null,
        dob_source: null,
        source: "staff",
        locale: "en",
        mfa_required: false,
        must_change_password: false,
        under_13: false,
        identifiers: [],
        created_at: "2026-01-02T04:15:00Z",
        purge_after: null,
      },
      account_type: "staff",
      mfa_enabled: false,
      missing_consents: [],
    },
  });
}

function accessOk(platform: string[]) {
  return HttpResponse.json({
    success: true,
    data: {
      user_id: USER,
      account_kind: "staff",
      status: "active",
      roles: [],
      direct_permissions: [],
      effective_platform: platform,
      effective_by_organisation: {},
    },
  });
}

function renderNav() {
  return renderAdmin(
    <AdminShellContext.Provider
      value={{
        topBar: null,
        menuOpen: true,
        toggleMenu: () => undefined,
        collapsed: false,
        toggleCollapsed: () => undefined,
      }}
    >
      <AdminNav
        pathname="/admin"
        onClose={() => undefined}
        onSignOut={() => undefined}
        onSignOutEverywhere={async () => undefined}
      />
    </AdminShellContext.Provider>,
  );
}

describe("admin capability UI", () => {
  beforeEach(() => {
    server.use(
      http.get(`${API}/api/v1/me`, () => meOk()),
      http.get(`${API}/api/v1/admin/school-leads`, () =>
        HttpResponse.json({ success: true, data: [], meta: { pagination: { total: 0 } } }),
      ),
      http.get(`${API}/api/v1/enrollment/change-requests`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          meta: { pagination: { limit: 20, offset: 0, total: 0 } },
        }),
      ),
      http.get(`${API}/api/v1/users/duplicates`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          meta: { pagination: { limit: 20, offset: 0, total: 0 } },
        }),
      ),
      http.get(`${API}/api/v1/notifications/admin/deliveries`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          meta: { pagination: { limit: 20, next_cursor: null, has_more: false } },
        }),
      ),
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "no" } }, { status: 403 }),
      ),
    );
  });

  it("keeps Content in the nav when self-access is forbidden (unknown grants)", async () => {
    renderNav();
    expect(await screen.findByRole("link", { name: "Content" })).toBeTruthy();
  });

  it("hides admin navigation for a school account that cannot read its grants", async () => {
    server.use(http.get(`${API}/api/v1/me`, () => meOk("member")));
    renderNav();
    expect(await screen.findByRole("link", { name: "Overview" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Accounts" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Content" })).toBeNull();
      expect(screen.queryByRole("link", { name: "School leads" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Schools" })).toBeNull();
    });
  });

  it("hides Content when platform grants are known and lack content/curriculum read", async () => {
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        accessOk(["users:read", "organisations:read", "notifications:read"]),
      ),
    );
    renderNav();
    expect(await screen.findByRole("link", { name: "Accounts" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Content" })).toBeNull();
    });
  });

  it("shows Content when the caller holds content and curriculum read", async () => {
    server.use(
      http.get(`${API}/api/v1/rbac/users/${USER}`, () =>
        accessOk(["content:read", "curriculum:read", "content:manage"]),
      ),
    );
    renderNav();
    expect(await screen.findByRole("link", { name: "Content" })).toBeTruthy();
  });
});
