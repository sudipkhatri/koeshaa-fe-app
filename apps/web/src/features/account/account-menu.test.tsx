import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, server } from "@/test/server";

import { AccountMenuItems } from "./AccountMenuItems";
import { renderAccount, serveMe } from "@/test/account-test-utils";

describe("account menu items", () => {
  it("shows who is signed in and links to the account pages under the shell's base", async () => {
    serveMe();
    server.use(
      http.get(`${API}/api/v1/notifications/unread-count`, () =>
        HttpResponse.json({ success: true, data: { unread: 3 } }),
      ),
    );
    renderAccount(
      <div role="menu">
        <AccountMenuItems base="/school/01J9Z8Y7X6W5V4T3S2R1Q0P9S1/account" onNavigate={vi.fn()} />
      </div>,
    );

    expect(await screen.findByText("Bina Karki")).toBeTruthy();
    expect(screen.getByText("bina@keoshaa.com")).toBeTruthy();
    expect(screen.getByText("Staff")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "My account" }).getAttribute("href")).toBe(
      "/school/01J9Z8Y7X6W5V4T3S2R1Q0P9S1/account",
    );
    expect(
      screen.getByRole("menuitem", { name: "Security and devices" }).getAttribute("href"),
    ).toBe("/school/01J9Z8Y7X6W5V4T3S2R1Q0P9S1/account/security");
    expect(await screen.findByText("3 unread")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: /^Notifications/ }).getAttribute("href")).toBe(
      "/school/01J9Z8Y7X6W5V4T3S2R1Q0P9S1/account/notifications",
    );
    expect(screen.getByRole("group", { name: "Language" })).toBeTruthy();
  });
});
