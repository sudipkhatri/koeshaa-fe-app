import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const API = "http://localhost:8000";

/** Record screens send audit page views in the background; tests that care override this. */
export const server = setupServer(
  http.post(`${API}/api/v1/audit/page-views`, () =>
    HttpResponse.json({ success: true, data: { accepted: 0 }, meta: {} }, { status: 202 }),
  ),
);
