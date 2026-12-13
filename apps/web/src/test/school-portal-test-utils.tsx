import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";

import { SCHOOL_ROLE_DEFAULT_PERMISSIONS, SchoolShellStub } from "@/features/school-portal";

import { renderAdmin } from "./admin-test-utils";
import { ORG, USER } from "./school-portal-ids";
import { API, server } from "./server";

export function ok(data: unknown) {
  return HttpResponse.json({ success: true, data });
}

export function school(id = ORG, name = "Everest School") {
  return {
    organisation_id: id,
    name,
    kind: "school",
    status: "active",
    role: "school_admin",
    title: "Principal",
    joined_at: "2026-01-02T04:15:00Z",
  };
}

export function organisation(name = "Everest School") {
  return {
    id: ORG,
    name,
    kind: "school",
    status: "active",
    contact_phone: "+9779800000001",
    pan_number: "301234567",
    vat_registered: true,
    created_at: "2026-01-02T04:15:00Z",
    address: {
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Lazimpat",
      ward: "2",
    },
  };
}

export function mockMeAndSchools(schools = [school()]) {
  server.use(
    http.get(`${API}/api/v1/me`, () =>
      ok({
        user: {
          id: USER,
          account_kind: "member",
          status: "active",
          name: "Hari Adhikari",
          date_of_birth: null,
          dob_source: null,
          source: "self",
          locale: "en",
          mfa_required: false,
          must_change_password: false,
          under_13: false,
          identifiers: [],
          created_at: "2026-01-02T04:15:00Z",
          purge_after: null,
        },
        account_type: null,
        mfa_enabled: false,
        missing_consents: [],
      }),
    ),
    http.get(`${API}/api/v1/me/schools`, () => ok(schools)),
    http.get(`${API}/api/v1/rbac/users/:userId`, () => {
      const byOrg: Record<string, string[]> = {};
      for (const row of schools) {
        byOrg[row.organisation_id] = [...(SCHOOL_ROLE_DEFAULT_PERMISSIONS[row.role] ?? [])];
      }
      return ok({
        user_id: USER,
        account_kind: "member",
        status: "active",
        roles: [],
        direct_permissions: [],
        effective_platform: [],
        effective_by_organisation: byOrg,
      });
    }),
  );
}

export function renderSchool(ui: ReactNode) {
  return renderAdmin(<SchoolShellStub>{ui}</SchoolShellStub>);
}
