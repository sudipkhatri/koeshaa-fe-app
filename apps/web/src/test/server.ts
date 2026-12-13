import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const API = "http://localhost:8000";

/**
 * Record screens send audit page views in the background, and dashboards load a saved
 * layout (none by default); tests that care override these.
 */
export const server = setupServer(
  http.post(`${API}/api/v1/audit/page-views`, () =>
    HttpResponse.json({ success: true, data: { accepted: 0 }, meta: {} }, { status: 202 }),
  ),
  http.get(`${API}/api/v1/me/dashboard-layout`, () =>
    HttpResponse.json({ success: true, data: null, meta: {} }),
  ),
);
