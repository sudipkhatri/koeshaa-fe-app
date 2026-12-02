import type { components } from "@keoshaa/api-client";
import { http, HttpResponse } from "msw";

import { API, server } from "@/test/server";

type Me = components["schemas"]["MeRead"];
type Identifier = components["schemas"]["IdentifierRead"];

export { renderAdmin as renderAccount } from "@/features/admin/admin-test-utils";

export const USER_ID = "01JBK7R4M2QX8T3WF6N0ZVYC9D";
export const EMAIL_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9E1";
export const PHONE_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9P1";
export const ME = `${API}/api/v1/me`;

export const email: Identifier = {
  id: EMAIL_ID,
  kind: "email",
  value: "bina@keoshaa.com",
  verified_at: "2026-09-28T04:15:00Z",
};

export const phone: Identifier = {
  id: PHONE_ID,
  kind: "phone",
  value: "+9779801122334",
  verified_at: null,
};

export function me(overrides: Partial<Me> = {}, identifiers: Identifier[] = [email, phone]): Me {
  return {
    user: {
      id: USER_ID,
      account_kind: "staff",
      status: "active",
      name: "Bina Karki",
      date_of_birth: null,
      dob_source: null,
      source: "platform",
      locale: "en",
      mfa_required: true,
      must_change_password: false,
      under_13: null,
      identifiers,
      created_at: "2026-07-17T04:15:00Z",
      purge_after: null,
    },
    account_type: "staff",
    mfa_enabled: true,
    missing_consents: [],
    data_saver: false,
    second_device_notice: false,
    ...overrides,
  };
}

export function serveMe(data: Me = me()) {
  server.use(http.get(ME, () => HttpResponse.json({ success: true, data })));
}

export function apiError(code: string, status: number, field?: string) {
  return HttpResponse.json(
    {
      success: false,
      error: {
        code,
        message: "from the server",
        details: field ? [{ field, code: "invalid", message: "from the server" }] : [],
      },
    },
    { status },
  );
}
