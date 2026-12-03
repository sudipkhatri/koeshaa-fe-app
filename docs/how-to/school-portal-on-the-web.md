# School portal on the web

School staff open `/school` in the web app. The page restores the session from the backend's HttpOnly refresh cookie. If that cookie is missing, the same page asks for a sign-in.

Forgot password on that sign-in screen is self-serve: the person asks for a code (`POST /api/v1/auth/codes` with `purpose: "reset"`), enters it, then sets a new password (`POST /api/v1/auth/password/reset`). There is no admin action to set another person's password.

`GET /api/v1/me/schools` decides which schools the person can open. One school redirects straight into it; several show a picker.

| Screen          | Path                                       | Endpoint                                                                                                                                                                                                    |
| --------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview        | `/school/{organisationId}`                 | Seats, contracts and progress overview; signed-in / studied-this-week counts, to-do and Ask for more stay "API to be added"                                                                                 |
| People          | `/school/{organisationId}/people`          | `GET`/`POST`/`DELETE` `/api/v1/organisations/{id}/members`, account lookup via `GET /api/v1/users`. List uses shared TanStack `DataTable` ([ADR 0006](../adr/0006-web-client-stack-table-state-motion.md)). |
| School details  | `/school/{organisationId}/details`         | `GET`/`PATCH` `/api/v1/organisations/{id}`, school switcher from `GET /api/v1/me/schools`                                                                                                                   |
| Students        | `/school/{organisationId}/students`        | `GET`/`POST`/`PATCH`/`…/remove` organisation students                                                                                                                                                       |
| Add students    | `/school/{organisationId}/import`          | Stub: no bulk upload route yet; add one-by-one from Students                                                                                                                                                |
| Progress        | `/school/{organisationId}/progress`        | `GET …/progress` and `GET …/progress/classes/{grade_level_id}`                                                                                                                                              |
| Change requests | `/school/{organisationId}/change-requests` | `GET /api/v1/organisations/{id}/enrollment-change-requests` and `POST …/{request_id}/decision`; same card as the admin queue                                                                                |
| Session         | Account menu                               | Sign out (`POST /api/v1/auth/sign-out`) and Sign out of all devices (`POST /api/v1/auth/sign-out-everywhere`)                                                                                               |
| My account      | `/school/{organisationId}/account`         | Profile, Security and devices, Notifications: the same pages as the admin console, see [Staff account pages](admin-on-the-web.md#staff-account-pages)                                                       |
| Drive           | `/school/{organisationId}/drive`           | Stub: the Drive API serves only the platform drive and cannot choose a school (see [Drive](admin-on-the-web.md#drive))                                                                                      |

Landing **School sign in** points here. Platform staff still use `/admin`.
