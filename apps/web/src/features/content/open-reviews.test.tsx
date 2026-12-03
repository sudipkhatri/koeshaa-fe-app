import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { renderAdmin } from "@/test/admin-test-utils";
import { OpenReviewsPanel } from "./OpenReviewsPanel";

const REVIEW = "01J9Z8Y7X6W5V4T3S2R1Q0P9V1";
const QUESTION = "01J9Z8Y7X6W5V4T3S2R1Q0P9Q1";
const RELEASE = "01J9Z8Y7X6W5V4T3S2R1Q0P9R8";
const LIST = `${API}/api/v1/content/reviews`;

const waiting = {
  id: REVIEW,
  content_release_id: RELEASE,
  entity_type: "question",
  entity_id: QUESTION,
  status: "in_review",
  reviewer_id: null,
  notes: null,
  decided_at: null,
};

function listed(data: unknown[]) {
  return HttpResponse.json({
    success: true,
    data,
    meta: { pagination: { limit: 20, offset: 0, total: data.length } },
  });
}

describe("reviews waiting for a decision", () => {
  it("stays hidden when no review is open", async () => {
    const asked: string[] = [];
    server.use(
      http.get(LIST, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("status") ?? "");
        return listed([]);
      }),
    );
    renderAdmin(<OpenReviewsPanel />);
    await waitFor(() => expect(asked).toEqual(["in_review"]));
    expect(screen.queryByRole("region", { name: /Waiting for review/ })).toBeNull();
  });

  it("lists reviews in review and approves one without submitting it again", async () => {
    let open = [waiting];
    const calls: string[] = [];
    const decisions: unknown[] = [];
    server.use(
      http.get(LIST, () => listed(open)),
      http.post(`${LIST}/:id/submit`, ({ params }) => {
        calls.push(`submit ${String(params.id)}`);
        return HttpResponse.json({ success: true, data: waiting });
      }),
      http.post(`${LIST}/:id/decision`, async ({ params, request }) => {
        calls.push(`decision ${String(params.id)}`);
        decisions.push(await request.json());
        open = [];
        return HttpResponse.json({ success: true, data: { ...waiting, status: "approved" } });
      }),
    );
    renderAdmin(<OpenReviewsPanel />);

    expect(await screen.findByRole("region", { name: /Waiting for review/ })).toBeTruthy();
    expect(screen.getByText("Question · R1Q0P9Q1")).toBeTruthy();
    expect(screen.getByText("Release R1Q0P9R8")).toBeTruthy();
    expect(screen.getByText("Open")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => expect(calls).toEqual([`decision ${REVIEW}`]));
    expect(decisions).toEqual([{ decision: "approved" }]);
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: /Waiting for review/ })).toBeNull(),
    );
  });

  it("keeps the review listed and shows why when approving fails", async () => {
    server.use(
      http.get(LIST, () => listed([waiting])),
      http.post(`${LIST}/:id/decision`, () =>
        HttpResponse.json(
          { success: false, error: { code: "FORBIDDEN", message: "not for display" } },
          { status: 403 },
        ),
      ),
    );
    renderAdmin(<OpenReviewsPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

    expect((await screen.findByRole("alert")).textContent).toBe("You cannot do this.");
    expect(screen.queryByText("not for display")).toBeNull();
    expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  });

  it("says there is no connection when approving cannot reach the server", async () => {
    server.use(
      http.get(LIST, () => listed([waiting])),
      http.post(`${LIST}/:id/decision`, () => HttpResponse.error()),
    );
    renderAdmin(<OpenReviewsPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No connection. Check your internet and try again.",
    );
  });

  it("offers a retry when the list cannot load", async () => {
    let fail = true;
    server.use(
      http.get(LIST, () =>
        fail
          ? HttpResponse.json(
              { success: false, error: { code: "HTTP_500", message: "boom" } },
              { status: 500 },
            )
          : listed([waiting]),
      ),
    );
    renderAdmin(<OpenReviewsPanel />);

    expect(await screen.findByText("Open reviews could not be loaded.")).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Approve" })).toBeTruthy();
  });

  it("shows the offline message when the list cannot reach the server", async () => {
    server.use(http.get(LIST, () => HttpResponse.error()));
    renderAdmin(<OpenReviewsPanel />);

    expect(
      await screen.findByText("Check your mobile data or Wi-Fi, then try again."),
    ).toBeTruthy();
  });
});
