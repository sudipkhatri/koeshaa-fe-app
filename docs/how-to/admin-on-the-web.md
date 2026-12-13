# Admin on the web

Staff open `/admin` in the web app. The page restores the session from the backend's HttpOnly refresh cookie. If that cookie is missing, the same page asks for a sign-in.

## Permissions (what the UI shows)

The console gates nav, deep links and write actions on **platform permissions**, not role name strings. Shared matching lives in `lib/permissions.ts`; admin’s catalogue is `ADMIN_PERM` / `ADMIN_NAV_PERMISSIONS` (school uses a separate `SCHOOL_PERM` map — do not mix them). Prefer `GET /api/v1/rbac/users/{me}` → `effective_platform` via `lib/rbac-self-access.ts`. When that call returns **403** (no `rbac:read`) for **staff**, the UI keeps the full nav and does not invent grants — roles such as `content_manager` still reach Content, and the API remains the authority. A **school member** (`account_kind: member`) on this console is not given that fallback: missing grants hide the admin nav and overview tools, and Overview points them at the school portal.

Examples: Content needs `content:read` and `curriculum:read` to appear in the sidebar; **Add content** and content tools need `content:manage`; open-review **Approve** needs `content:review`. A hidden control is never the security control.

Admin list and nested tables use the shared TanStack Table shell (`components/ui/data-table`) with Zustand or local sort state ([ADR 0006](../adr/0006-web-client-stack-table-state-motion.md)). Pass `fetching` for background refetch dimming; use `rowClassName` for pinned/current highlights and `roomy` inside bordered panels. When the full list is already in memory (e.g. published releases), pass `pageWindow` so client sort runs on the full set before the page slice. Do not wrap the table in page-change motion. Organisations search is debounced (300ms) and submit flushes immediately; Accounts keep validated submit search. Card lists (change requests, duplicates, content edits) use the shared `TablePager` only. Multiple tables on one screen (roles) keep local sort state per table.

The area calls every admin endpoint the API currently publishes:

| Screen          | Endpoint                                                                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| School leads    | `GET /api/v1/admin/school-leads`, `GET` and `PATCH /api/v1/admin/school-leads/{lead_id}` (list shows `assigned_name`; PATCH still sends `assigned_to`)                                   |
| Change requests | `GET /api/v1/enrollment/change-requests`, `POST /api/v1/enrollment/change-requests/{request_id}/decision`; a request with `route_to: school` names and links its school                  |
| Duplicates      | `GET /api/v1/users/duplicates`, `POST /api/v1/users/duplicates/{duplicate_id}/decision`                                                                                                  |
| Schools         | `GET` and `POST /api/v1/organisations`, `GET` and `PATCH /api/v1/organisations/{organisation_id}`, `POST .../status`, `POST` and `DELETE .../members`, `GET /api/v1/me/schools`          |
| Settings        | `GET /api/v1/admin/settings`, `PUT /api/v1/admin/settings/{key}`, `GET /api/v1/admin/settings/{key}/history`                                                                             |
| Webhooks        | `GET` and `POST /api/v1/notifications/admin/webhooks`, `PATCH` and `DELETE .../{endpoint_id}`                                                                                            |
| Deliveries      | `GET /api/v1/notifications/admin/deliveries`                                                                                                                                             |
| Site pages      | `POST /api/v1/admin/site-pages`                                                                                                                                                          |
| Content edits   | `GET /api/v1/content/changes`, `GET /api/v1/content/changes/{change_id}` (See it), `POST …/decision`                                                                                     |
| Open reviews    | `GET /api/v1/content/reviews` (`draft`, `in_review`, `changes_requested`); list only, the console does not submit or close reviews                                                       |
| Demo sets       | `/admin/content/demo-sets`: current set from `GET /api/v1/catalog/grade-levels/{grade}/demo`, saved with `PUT /api/v1/content/demo-sets/{grade_level_id}` (15 to 30 question ids)        |
| Subject pools   | Draft **Delete draft** (after confirmation): `DELETE /api/v1/curriculum/pool-versions/{version_id}`                                                                                      |
| Account family  | **Link a parent**: find by phone, email or username (`GET /api/v1/users?identifier_kind=…&identifier=…`), then `POST /api/v1/users/{user_id}/guardianships`                              |
| Account access  | `/admin/accounts/{userId}/access`: assign/revoke roles and direct permissions; organisation roles pick a school by name via `GET /api/v1/organisations?kind=school&q=…` (no pasted ULID) |
| Session         | Sign-in cookie restore; account menu **Sign out** (`POST /api/v1/auth/sign-out`) and **Sign out of all devices** (`POST /api/v1/auth/sign-out-everywhere`)                               |
| My account      | `/admin/account`, `/admin/account/security`, `/admin/account/notifications`: see [Staff account pages](#staff-account-pages)                                                             |
| Drive           | `/admin/drive`: see [Drive](#drive)                                                                                                                                                      |

## Drive

`/admin/drive` (System group) shows the platform drive (`features/drive`):

| Action             | Endpoints                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quota              | `GET /api/v1/drive`                                                                                                                                           |
| Browse             | `GET /drive/children` (root) and `GET /drive/nodes/{node_id}/children`, cursor paging; the list refreshes every 5 seconds while a file is being checked       |
| New folder, rename | `POST /drive/folders`; `PATCH /drive/nodes/{node_id}` with `name`                                                                                             |
| Delete, restore    | `DELETE /drive/nodes/{node_id}` moves to **Deleted files** (`GET /drive/trash`); `POST /drive/nodes/{node_id}/restore`                                        |
| Upload             | `POST /drive/uploads`, `PUT` each part to its signed URL, `POST /drive/uploads/{upload_id}/parts/refresh` for missing or expired URLs, then `POST …/complete` |
| Download, versions | `GET /drive/nodes/{node_id}/download` (clean files only, opens the signed URL); `GET /drive/nodes/{node_id}/versions`                                         |

A file appears as "Being checked" until its virus scan is clean. If the folder already has a file with that name, the upload asks whether to **Replace** (adds a version) or **Keep both**. Parts go straight from the browser to storage, three at a time, so the storage bucket must allow cross-origin `PUT` from the web origin. Moving items between folders (`PATCH` with `parent_id`) is not shown yet. `GET /drive/nodes/{node_id}` is not used because the folder path is kept while browsing.

The school portal has a Drive page marked "API to be added": the Drive API serves only the platform drive and cannot choose a school.

## Staff account pages

The account menu links to three pages, shared by the admin console and the school portal (`features/account`; each shell supplies its own page frame and sign-out handlers):

| Page                 | Endpoints                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile              | `GET` and `PATCH /api/v1/me`; `POST /me/identifiers/code`, then `POST /me/identifiers` or `POST /me/identifiers/replace`; `DELETE /me/identifiers/{identifier_id}` with the current password                                                 |
| Security and devices | `POST /me/password`; `GET /me/devices` and `DELETE /me/devices/{device_id}`; sign out everywhere; `POST /me/close/code` and `POST /me/close`; `POST /me/mfa/recovery-codes`                                                                  |
| Notifications        | `GET /notifications` (`unread`, `limit`, `cursor`), `GET /notifications/unread-count`, `POST /notifications/{notification_id}/read`, `POST /notifications/read-all`, `GET` and `PUT /notifications/preferences`, `GET /notifications/stream` |

The stream is read with `fetch` because `EventSource` cannot send the bearer token. Any event refreshes the list and the unread count; a dropped stream reconnects with backoff (up to 30 seconds) and the lists refresh on window focus in the meantime. Notification links are followed only when they are a same-site path or an `http(s)` address.

Agreeing to an outstanding document (`missing_consents` on `GET /me`) has no self-serve endpoint yet, so Profile only flags it.

The backend must list the web origin in `AUTH_ALLOWED_ORIGINS` so the refresh cookie is sent. See [Configuration](../reference/configuration.md).

A webhook signing secret and an authenticator setup key are shown once on the page and are not stored by the app.

Anyone can ask the team to call a school at `/schools` (`POST /api/v1/public/school-leads`). That form does not create the school. Staff create it under Schools, then can paste its id onto a won lead.
