import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { page, renderAdmin } from "@/test/admin-test-utils";
import { API, server } from "@/test/server";

import { NotificationsPanel } from "./NotificationsPanel";

const ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9N1";

describe("NotificationsPanel", () => {
  it("shows the unread count, opens an item and marks everything read", async () => {
    let readOne = false;
    let readAll = false;
    server.use(
      http.get(`${API}/api/v1/notifications/unread-count`, () =>
        HttpResponse.json({ success: true, data: { unread: 2 } }),
      ),
      http.get(`${API}/api/v1/notifications`, () =>
        page([
          {
            id: ID,
            kind: "lead",
            title: "New school lead",
            body: "Everest School asked about Keoshaa",
            url: "/admin/school-leads",
            data: {},
            read_at: null,
            created_at: new Date().toISOString(),
          },
        ]),
      ),
      http.post(`${API}/api/v1/notifications/${ID}/read`, () => {
        readOne = true;
        return HttpResponse.json({ success: true, data: { id: ID } });
      }),
      http.post(`${API}/api/v1/notifications/read-all`, () => {
        readAll = true;
        return HttpResponse.json({ success: true, data: { updated: 2 } });
      }),
    );
    renderAdmin(<NotificationsPanel />);
    expect(await screen.findByText("2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    const panel = screen.getByRole("region", { name: "Notifications" });
    const link = await within(panel).findByRole("link", { name: /New school lead/ });
    expect(link.getAttribute("href")).toBe("/admin/school-leads");
    fireEvent.click(link);
    await waitFor(() => expect(readOne).toBe(true));
    fireEvent.click(within(panel).getByRole("button", { name: "Mark all read" }));
    await waitFor(() => expect(readAll).toBe(true));
  });
});
