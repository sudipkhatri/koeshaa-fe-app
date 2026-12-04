import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { server } from "@/test/server";

import { AccountProfile } from "./AccountProfile";
import { ME, USER_ID, apiError, me, renderAccount, serveMe } from "@/test/account-test-utils";

function typeName(value: string) {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value } });
}

describe("account profile", () => {
  beforeEach(() => window.localStorage.clear());

  it("shows the profile, sign-in methods and account facts", async () => {
    serveMe();
    renderAccount(<AccountProfile />);

    expect(await screen.findByLabelText("Name")).toHaveProperty("value", "Bina Karki");
    expect(screen.getByText("bina@keoshaa.com")).toBeTruthy();
    expect(screen.getByText("Not verified")).toBeTruthy();
    expect(screen.getByText(USER_ID)).toBeTruthy();
    expect(screen.getByText("Staff accounts hold no date of birth.")).toBeTruthy();
    expect(screen.getByText("What staff cannot do here")).toBeTruthy();
    expect(screen.queryByText("There is an updated document to agree to")).toBeNull();
  });

  it("saves the name and language", async () => {
    let body: unknown;
    serveMe();
    server.use(
      http.patch(ME, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          success: true,
          data: { ...me().user, name: "Bina K.", locale: "ne" },
        });
      }),
    );
    renderAccount(<AccountProfile />);
    await screen.findByLabelText("Name");
    typeName("  Bina K. ");
    fireEvent.click(screen.getByLabelText("Language"));
    fireEvent.click(await screen.findByRole("option", { name: "नेपाली" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(body).toEqual({ name: "Bina K.", locale: "ne" }));
    expect(await screen.findByText("सेभ भयो")).toBeTruthy();
  });

  it("sends only the language when only the language changed", async () => {
    let body: unknown;
    serveMe();
    server.use(
      http.patch(ME, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { ...me().user, locale: "ne" } });
      }),
    );
    renderAccount(<AccountProfile />);
    await screen.findByLabelText("Name");
    fireEvent.click(screen.getByLabelText("Language"));
    fireEvent.click(await screen.findByRole("option", { name: "नेपाली" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(body).toEqual({ locale: "ne" }));
  });

  it("asks for a name before saving", async () => {
    serveMe();
    renderAccount(<AccountProfile />);
    await screen.findByLabelText("Name");
    typeName("   ");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter your name.")).toBeTruthy();
  });

  it("puts a server validation error on the name and keeps what was typed", async () => {
    serveMe();
    server.use(http.patch(ME, () => apiError("VALIDATION_ERROR", 422, "name")));
    renderAccount(<AccountProfile />);
    await screen.findByLabelText("Name");
    typeName("Bina Karki Shrestha");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      (await screen.findAllByText("Please check what you typed and try again.")).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText("from the server")).toBeNull();
    expect(screen.getByLabelText("Name")).toHaveProperty("value", "Bina Karki Shrestha");
  });

  it("keeps the typed name when the connection drops", async () => {
    serveMe();
    server.use(http.patch(ME, () => HttpResponse.error()));
    renderAccount(<AccountProfile />);
    await screen.findByLabelText("Name");
    typeName("Bina R.");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("button", { name: "No connection" })).toBeTruthy();
    expect(screen.getByLabelText("Name")).toHaveProperty("value", "Bina R.");
  });

  it("flags documents still to agree to, with the missing endpoint noted", async () => {
    serveMe(me({ missing_consents: ["privacy_notice"] }));
    renderAccount(<AccountProfile />);
    expect(await screen.findByText("There is an updated document to agree to")).toBeTruthy();
    expect(screen.getByText("Outstanding: privacy_notice.")).toBeTruthy();
    expect(screen.getByText(/no self-serve route to record that you agreed/)).toBeTruthy();
  });

  it("offers a retry when the account cannot load", async () => {
    server.use(http.get(ME, () => apiError("HTTP_500", 500)));
    renderAccount(<AccountProfile />);
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("says when there is no connection", async () => {
    server.use(http.get(ME, () => HttpResponse.error()));
    renderAccount(<AccountProfile />);
    expect(await screen.findByText("No connection")).toBeTruthy();
  });
});
