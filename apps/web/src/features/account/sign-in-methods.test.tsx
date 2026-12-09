import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/test/server";

import { AccountProfile } from "./AccountProfile";
import {
  EMAIL_ID,
  ME,
  apiError,
  email,
  me,
  renderAccount,
  serveMe,
} from "@/test/account-test-utils";

const CODE = `${ME}/identifiers/code`;
const NEW_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N9";

function sent(to: string) {
  return HttpResponse.json(
    { success: true, data: { sent_to: to, expires_in: 600 } },
    { status: 202 },
  );
}

function created(value: string) {
  return HttpResponse.json(
    { success: true, data: { id: NEW_ID, kind: "phone", value, verified_at: null } },
    { status: 201 },
  );
}

async function openAdd() {
  fireEvent.click(await screen.findByRole("button", { name: "Add a method" }));
  return screen.getByRole("form", { name: "Add a sign-in method" });
}

function fill(form: HTMLElement, label: string, value: string) {
  fireEvent.change(within(form).getByLabelText(label), { target: { value } });
}

describe("sign-in methods", () => {
  it("sends a code to the new phone and adds it with the password", async () => {
    let codeBody: unknown;
    let addBody: unknown;
    serveMe();
    server.use(
      http.post(CODE, async ({ request }) => {
        codeBody = await request.json();
        return sent("+977 98•••••34");
      }),
      http.post(`${ME}/identifiers`, async ({ request }) => {
        addBody = await request.json();
        return created("+9779800000031");
      }),
    );
    renderAccount(<AccountProfile />);
    const form = await openAdd();
    fill(form, "Phone or email", "98000 00031");
    fireEvent.click(within(form).getByRole("button", { name: "Send" }));

    expect(await within(form).findByText("Code sent to +977 98•••••34.")).toBeTruthy();
    expect(codeBody).toEqual({ identifier: "+9779800000031" });
    expect(within(form).getByRole("button", { name: "Resend code in 60s" })).toHaveProperty(
      "disabled",
      true,
    );
    fill(form, "Code we sent", "123456");
    fill(form, "Current password", "secret-pass");
    fireEvent.click(within(form).getByRole("button", { name: "Add method" }));

    await waitFor(() =>
      expect(addBody).toEqual({
        identifier: "+9779800000031",
        code: "123456",
        current_password: "secret-pass",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("form", { name: "Add a sign-in method" })).toBeNull(),
    );
  });

  it("will not send a code to something that is not a phone or email", async () => {
    serveMe();
    renderAccount(<AccountProfile />);
    const form = await openAdd();
    fill(form, "Phone or email", "binak");
    fireEvent.click(within(form).getByRole("button", { name: "Send" }));
    expect(await within(form).findByText("Enter a phone number or an email.")).toBeTruthy();
  });

  it("asks for a code to be sent before adding", async () => {
    serveMe();
    renderAccount(<AccountProfile />);
    const form = await openAdd();
    fill(form, "Phone or email", "bina.k@example.com");
    fill(form, "Code we sent", "123456");
    fill(form, "Current password", "secret-pass");
    fireEvent.click(within(form).getByRole("button", { name: "Add method" }));
    expect(await within(form).findByText("Send a code first.")).toBeTruthy();
  });

  it("shows when codes are rate limited", async () => {
    serveMe();
    server.use(http.post(CODE, () => apiError("TOO_MANY_REQUESTS", 429)));
    renderAccount(<AccountProfile />);
    const form = await openAdd();
    fill(form, "Phone or email", "bina.k@example.com");
    fireEvent.click(within(form).getByRole("button", { name: "Send" }));
    expect(await within(form).findByText(/Too many tries/)).toBeTruthy();
    expect(within(form).getByLabelText("Phone or email")).toHaveProperty(
      "value",
      "bina.k@example.com",
    );
  });

  it("replaces the email with a new one", async () => {
    let body: unknown;
    serveMe();
    server.use(
      http.post(CODE, () => sent("b•••@example.com")),
      http.post(`${ME}/identifiers/replace`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { ...email, value: "new@example.com" } });
      }),
    );
    renderAccount(<AccountProfile />);
    fireEvent.click(await screen.findByRole("button", { name: "Replace bina@keoshaa.com" }));
    const form = screen.getByRole("form", { name: "Replace bina@keoshaa.com" });
    fill(form, "Phone or email", "New@Example.com");
    fireEvent.click(within(form).getByRole("button", { name: "Send" }));
    await within(form).findByText("Code sent to b•••@example.com.");
    fill(form, "Code we sent", "654321");
    fill(form, "Current password", "secret-pass");
    fireEvent.click(within(form).getByRole("button", { name: "Replace method" }));

    await waitFor(() =>
      expect(body).toEqual({
        replace_id: EMAIL_ID,
        identifier: "new@example.com",
        code: "654321",
        current_password: "secret-pass",
      }),
    );
  });

  it("removes a method after the password is confirmed", async () => {
    let body: unknown;
    let removed = "";
    serveMe();
    server.use(
      http.delete(`${ME}/identifiers/:id`, async ({ params, request }) => {
        removed = String(params.id);
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderAccount(<AccountProfile />);
    fireEvent.click(await screen.findByRole("button", { name: "Remove bina@keoshaa.com" }));
    const form = screen.getByRole("form", { name: "Remove bina@keoshaa.com?" });
    fireEvent.click(within(form).getByRole("button", { name: "Remove it" }));
    expect(await within(form).findByText("Enter your current password.")).toBeTruthy();
    fill(form, "Current password", "secret-pass");
    fireEvent.click(within(form).getByRole("button", { name: "Remove it" }));

    await waitFor(() => expect(body).toEqual({ current_password: "secret-pass" }));
    expect(removed).toBe(EMAIL_ID);
  });

  it("keeps the password when removing fails", async () => {
    serveMe();
    server.use(http.delete(`${ME}/identifiers/:id`, () => apiError("FORBIDDEN", 403)));
    renderAccount(<AccountProfile />);
    fireEvent.click(await screen.findByRole("button", { name: "Remove bina@keoshaa.com" }));
    const form = screen.getByRole("form", { name: "Remove bina@keoshaa.com?" });
    fill(form, "Current password", "wrong-pass");
    fireEvent.click(within(form).getByRole("button", { name: "Remove it" }));
    expect(await within(form).findByRole("alert")).toBeTruthy();
    expect(within(form).getByLabelText("Current password")).toHaveProperty("value", "wrong-pass");
  });

  it("will not remove the last way to sign in", async () => {
    serveMe(me({}, [email]));
    renderAccount(<AccountProfile />);
    expect(await screen.findByRole("button", { name: "Last one" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});
