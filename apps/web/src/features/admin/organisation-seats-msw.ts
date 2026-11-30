import { http, HttpResponse } from "msw";

import { API } from "@/test/server";

/** Empty seats/contracts/students handlers for screens that mount OrganisationSide. */
export function organisationSeatHandlers(organisationId = ":id") {
  const base = `${API}/api/v1/organisations/${organisationId}`;
  return [
    http.get(`${base}/seats`, () =>
      HttpResponse.json({
        success: true,
        data: { academic_year: null, seats: 0, used: 0, free: 0 },
      }),
    ),
    http.get(`${base}/contracts`, () => HttpResponse.json({ success: true, data: [] })),
    http.get(`${base}/students`, () =>
      HttpResponse.json({
        success: true,
        data: {
          students: [],
          seats: { academic_year: null, seats: 0, used: 0, free: 0 },
        },
        meta: { pagination: { limit: 50, next_cursor: null, has_more: false } },
      }),
    ),
  ];
}
