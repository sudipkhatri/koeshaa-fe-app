# School portal on the web

School staff open `/school` in the web app. The page restores the session from the backend's HttpOnly refresh cookie. If that cookie is missing, the same page asks for a sign-in.

Forgot password on that sign-in screen is self-serve: the person asks for a code (`POST /api/v1/auth/codes` with `purpose: "reset"`), enters it, then sets a new password (`POST /api/v1/auth/password/reset`). There is no admin action to set another person's password.

`GET /api/v1/me/schools` decides which schools the person can open. One school redirects straight into it; several show a picker.

## Permissions (what the UI shows)

The portal gates nav, routes and write actions on **permissions**, not role name strings. Matching is shared with admin (`lib/permissions.ts`); the school catalogue is `SCHOOL_PERM` / `SCHOOL_NAV_PERMISSIONS` (admin keeps `ADMIN_PERM` separately). Prefer `GET /api/v1/rbac/users/{me}` → `effective_platform` + `effective_by_organisation[{organisationId}]` via `lib/rbac-self-access.ts`. When that call returns **403** (no `rbac:read`), the UI falls back to the membership `role` from `GET /me/schools` using the backend system-role defaults:

| Role           | Default permissions                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `school_admin` | `organisations:read`, `organisations:manage_staff`, `school_students:read`, `school_students:manage`, `notifications:read` |
| `school_staff` | `organisations:read`, `school_students:read`, `notifications:read`                                                         |

Examples: Add students / import and student create/attach/remove need `school_students:manage`; People add/remove need `organisations:manage_staff`; school details edit needs platform `organisations:manage` (school roles are read-only there). Drive is omitted from the sidebar (platform drive only). The backend still authorises every call; a hidden button is never the security control.

| Screen          | Path                                       | Endpoint                                                                                                                                                                                                    |
| --------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview        | `/school/{organisationId}`                 | Seats, contracts and progress overview; signed-in / studied-this-week counts, to-do and Ask for more stay "API to be added"                                                                                 |
| People          | `/school/{organisationId}/people`          | `GET`/`POST`/`DELETE` `/api/v1/organisations/{id}/members`, account lookup via `GET /api/v1/users`. List uses shared TanStack `DataTable` ([ADR 0006](../adr/0006-web-client-stack-table-state-motion.md)). |
| School details  | `/school/{organisationId}/details`         | `GET`/`PATCH` `/api/v1/organisations/{id}`, school switcher from `GET /api/v1/me/schools`                                                                                                                   |
| Students        | `/school/{organisationId}/students`        | `GET`/`POST`/`PATCH`/`…/remove` organisation students                                                                                                                                                       |
| Add students    | `/school/{organisationId}/import`          | Student import template/upload/confirm (`…/student-imports/*`); needs `school_students:manage`                                                                                                              |
| Progress        | `/school/{organisationId}/progress`        | `GET …/progress` and `GET …/progress/classes/{grade_level_id}`                                                                                                                                              |
| Change requests | `/school/{organisationId}/change-requests` | `GET /api/v1/organisations/{id}/enrollment-change-requests` and `POST …/{request_id}/decision`; same card as the admin queue                                                                                |
| Session         | Account menu                               | Sign out (`POST /api/v1/auth/sign-out`) and Sign out of all devices (`POST /api/v1/auth/sign-out-everywhere`)                                                                                               |
| My account      | `/school/{organisationId}/account`         | Profile, Security and devices, Notifications: the same pages as the admin console, see [Staff account pages](admin-on-the-web.md#staff-account-pages)                                                       |
| Drive           | `/school/{organisationId}/drive`           | Not in nav; deep link shows forbidden. Platform Drive stays under `/admin/drive`                                                                                                                            |

Landing **School sign in** points here. Platform staff still use `/admin`.
