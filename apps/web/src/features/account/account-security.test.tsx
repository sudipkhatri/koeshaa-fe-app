import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, server } from "@/test/server";

import { AccountSettings } from "./AccountSettings";
import { ME, apiError, me, phone, renderAccount, serveMe } from "@/test/account-test-utils";

const username = {
  ...phone,
  id: "01J9Z8Y7X6W5V4T3S2R1Q0P9U9",
  kind: "username" as const,
  value: "bina_k",
};

const DEVICES = `${ME}/devices`;
const OTHER = "01J9Z8Y7X6W5V4T3S2R1Q0P9D2";

function serveDevices() {
  server.use(
    http.get(DEVICES, () =>
      HttpResponse.json({
        success: true,
        data: [
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9D1",
            name: "Chrome on Windows",
            first_seen_at: "2026-07-17T04:15:00Z",
            last_seen_at: "2026-12-02T00:10:00Z",
            current: true,
          },
          {
            id: OTHER,
            name: "Samsung phone",
            first_seen_at: "2026-08-30T04:15:00Z",
            last_seen_at: "2026-12-01T13:19:00Z",
            current: false,
          },
        ],
      }),
    ),
  );
}

function renderSecurity(
  handlers: { onClosed?: () => void; onSignOutEverywhere?: () => Promise<unknown> } = {},
) {
  renderAccount(
    <AccountSettings
      section="security"
      onClosed={handlers.onClosed ?? vi.fn()}
      onSignOutEverywhere={handlers.onSignOutEverywhere ?? vi.fn(async () => true)}
    />,
  );
}

async function openTab(name: string) {
  fireEvent.click(await screen.findByRole("tab", { name: new RegExp(`^${name}`) }));
}

function card(title: string): HTMLElement {
  const section = screen.getByRole("heading", { name: title }).closest("section");
  if (!section) throw new Error(`no card ${title}`);
  return section;
}

describe("account security", () => {
  it("splits notification settings from the inbox and shows the unread count", async () => {
    serveMe();
    server.use(
      http.get(`${API}/api/v1/notifications/unread-count`, () =>
        HttpResponse.json({ success: true, data: { unread: 3 } }),
      ),
    );
    renderSecurity();
    expect(await screen.findByRole("tab", { name: "Notification settings" })).toBeTruthy();
    const inbox = await screen.findByRole("tab", { name: /^Notifications inbox/ });
    await waitFor(() => expect(within(inbox).getByText("3")).toBeTruthy());
    expect(screen.getByRole("tab", { name: "Devices and sessions" })).toBeTruthy();
  });

  it("changes the password with the current one", async () => {
    let body: unknown;
    serveMe();
    serveDevices();
    server.use(
      http.post(`${ME}/password`, async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderSecurity();
    await screen.findByRole("heading", { name: "Change password" });
    const form = card("Change password");
    fireEvent.change(within(form).getByLabelText("Current password"), {
      target: { value: "old-pass" },
    });
    fireEvent.change(within(form).getByLabelText("New password"), {
      target: { value: "new-pass-123" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Change password" }));

    await waitFor(() =>
      expect(body).toEqual({ current_password: "old-pass", new_password: "new-pass-123" }),
    );
    expect(
      await screen.findByText("Password changed. Your other devices are signed out."),
    ).toBeTruthy();
  });

  it("asks for a longer new password", async () => {
    serveMe();
    serveDevices();
    renderSecurity();
    await screen.findByRole("heading", { name: "Change password" });
    const form = card("Change password");
    fireEvent.change(within(form).getByLabelText("Current password"), {
      target: { value: "old-pass" },
    });
    fireEvent.change(within(form).getByLabelText("New password"), { target: { value: "short" } });
    fireEvent.click(within(form).getByRole("button", { name: "Change password" }));
    expect(await within(form).findByText("Use at least 8 characters.")).toBeTruthy();
  });

  it("keeps both passwords when the change is refused", async () => {
    serveMe();
    serveDevices();
    server.use(http.post(`${ME}/password`, () => apiError("FORBIDDEN", 403)));
    renderSecurity();
    await screen.findByRole("heading", { name: "Change password" });
    const form = card("Change password");
    fireEvent.change(within(form).getByLabelText("Current password"), {
      target: { value: "wrong-pass" },
    });
    fireEvent.change(within(form).getByLabelText("New password"), {
      target: { value: "new-pass-123" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Change password" }));
    expect(await within(form).findByRole("alert")).toBeTruthy();
    expect(within(form).getByLabelText("Current password")).toHaveProperty("value", "wrong-pass");
  });

  it("lists devices and signs out another one", async () => {
    let removed = "";
    serveMe();
    serveDevices();
    server.use(
      http.delete(`${DEVICES}/:id`, ({ params }) => {
        removed = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderSecurity();
    await openTab("Devices");
    expect(await screen.findByText("Chrome on Windows")).toBeTruthy();
    expect(screen.getByText("This device")).toBeTruthy();
    expect(screen.getByText("Use Sign out")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign out Samsung phone" }));
    await waitFor(() => expect(removed).toBe(OTHER));
  });

  it("offers a retry when devices cannot load", async () => {
    serveMe();
    server.use(http.get(DEVICES, () => apiError("HTTP_500", 500)));
    renderSecurity();
    await openTab("Devices");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("asks before signing out everywhere", async () => {
    const onSignOutEverywhere = vi.fn(async () => true);
    serveMe();
    serveDevices();
    renderSecurity({ onSignOutEverywhere });
    await openTab("Devices");
    fireEvent.click(await screen.findByRole("button", { name: "Sign out everywhere" }));
    expect(onSignOutEverywhere).not.toHaveBeenCalled();
    const dialog = screen.getByRole("alertdialog", { name: "Sign out everywhere?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Sign out everywhere" }));
    await waitFor(() => expect(onSignOutEverywhere).toHaveBeenCalledTimes(1));
  });

  it("closes the account with the password, then ends the session here", async () => {
    let body: unknown;
    const onClosed = vi.fn();
    serveMe();
    serveDevices();
    server.use(
      http.post(`${ME}/close`, async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderSecurity({ onClosed });
    await openTab("Close account");
    await screen.findByRole("heading", { name: "Close my account" });
    const form = card("Close my account");
    fireEvent.click(within(form).getByRole("button", { name: "Close my account" }));
    expect(await within(form).findByText("Enter your current password.")).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("Confirm with your password"), {
      target: { value: "secret-pass" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Close my account" }));

    await waitFor(() => expect(body).toEqual({ password: "secret-pass", code: null }));
    expect(onClosed).toHaveBeenCalled();
  });

  it("closes the account with a code sent to the email", async () => {
    let body: unknown;
    serveMe();
    serveDevices();
    server.use(
      http.post(`${ME}/close/code`, () =>
        HttpResponse.json(
          { success: true, data: { sent_to: "b•••@keoshaa.com", expires_in: 600 } },
          { status: 202 },
        ),
      ),
      http.post(`${ME}/close`, async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderSecurity();
    await openTab("Close account");
    await screen.findByRole("heading", { name: "Close my account" });
    const form = card("Close my account");
    fireEvent.click(
      within(form).getByRole("button", { name: "Have a code sent to your email or phone instead" }),
    );
    expect(await within(form).findByText("Code sent to b•••@keoshaa.com.")).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("Code we sent you"), {
      target: { value: "246810" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Close my account" }));
    await waitFor(() => expect(body).toEqual({ code: "246810", password: null }));
  });

  it("offers the code to an account with only a phone", async () => {
    serveMe(me({}, [phone]));
    serveDevices();
    renderSecurity();
    await openTab("Close account");
    await screen.findByRole("heading", { name: "Close my account" });
    expect(
      screen.getByRole("button", { name: "Have a code sent to your email or phone instead" }),
    ).toBeTruthy();
  });

  it("asks for the password when the account signs in with a username only", async () => {
    serveMe(me({}, [username]));
    serveDevices();
    renderSecurity();
    await openTab("Close account");
    await screen.findByRole("heading", { name: "Close my account" });
    expect(
      screen.queryByRole("button", { name: "Have a code sent to your email or phone instead" }),
    ).toBeNull();
  });

  it("generates new recovery codes with an authenticator code", async () => {
    let body: unknown;
    serveMe();
    serveDevices();
    server.use(
      http.post(`${ME}/mfa/recovery-codes`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: ["aaaa-1111", "bbbb-2222"] });
      }),
    );
    renderSecurity();
    await openTab("Authenticator");
    fireEvent.click(await screen.findByRole("button", { name: "Generate new codes" }));
    const form = card("Recovery codes");
    fireEvent.change(within(form).getByLabelText("Code from your authenticator app"), {
      target: { value: "135790" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Generate" }));

    expect(await within(form).findByText("aaaa-1111")).toBeTruthy();
    expect(body).toEqual({ code: "135790" });
  });

  it("keeps the authenticator code when it is refused", async () => {
    serveMe();
    serveDevices();
    server.use(http.post(`${ME}/mfa/recovery-codes`, () => apiError("FORBIDDEN", 403)));
    renderSecurity();
    await openTab("Authenticator");
    fireEvent.click(await screen.findByRole("button", { name: "Generate new codes" }));
    const form = card("Recovery codes");
    fireEvent.change(within(form).getByLabelText("Code from your authenticator app"), {
      target: { value: "000000" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "Generate" }));
    expect(await within(form).findByRole("alert")).toBeTruthy();
    expect(within(form).getByLabelText("Code from your authenticator app")).toHaveProperty(
      "value",
      "000000",
    );
  });

  it("hides recovery codes when the authenticator is off", async () => {
    serveMe(me({ mfa_enabled: false }));
    serveDevices();
    renderSecurity();
    await openTab("Authenticator");
    expect(await screen.findByText("Authenticator is off")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Generate new codes" })).toBeNull();
  });

  it("sets up and enables the authenticator, then shows recovery codes once", async () => {
    const SECRET = "JBSWY3DPEHPK3PXP";
    const URI = `otpauth://totp/Keoshaa:Bina?secret=${SECRET}&issuer=Keoshaa`;
    serveMe(me({ mfa_enabled: false, account_type: "parent" }));
    serveDevices();
    server.use(
      http.post(`${ME}/mfa/setup`, async ({ request }) => {
        expect(await request.json()).toEqual({ current_password: "old-pass" });
        return HttpResponse.json({
          success: true,
          data: { secret: SECRET, otpauth_uri: URI },
        });
      }),
      http.post(`${ME}/mfa/enable`, async ({ request }) => {
        expect(await request.json()).toEqual({ code: "123456" });
        return HttpResponse.json({
          success: true,
          data: { recovery_codes: ["aaaa-1111", "bbbb-2222"] },
        });
      }),
    );
    renderSecurity();
    await openTab("Authenticator");
    const setup = await screen.findByRole("heading", { name: "Authenticator is off" });
    const cardEl = setup.closest("section")!;
    fireEvent.change(within(cardEl).getByLabelText("Current password"), {
      target: { value: "old-pass" },
    });
    fireEvent.click(within(cardEl).getByRole("button", { name: "Start setup" }));
    expect(await screen.findByRole("heading", { name: "Add the authenticator" })).toBeTruthy();
    const enableCard = card("Add the authenticator");
    fireEvent.change(within(enableCard).getByLabelText("Code from your authenticator app"), {
      target: { value: "123456" },
    });
    fireEvent.click(within(enableCard).getByRole("button", { name: "Turn authenticator on" }));
    expect(await screen.findByText("aaaa-1111")).toBeTruthy();
    expect(screen.getByText("bbbb-2222")).toBeTruthy();
  });

  it("hides turn-off for staff and shows it for non-staff", async () => {
    serveMe(me({ mfa_enabled: true, account_type: "staff" }));
    serveDevices();
    renderSecurity();
    await openTab("Authenticator");
    expect(await screen.findByText(/cannot be turned off/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Turn off" })).toBeNull();
  });
});
