# OpenAPI follow-ups (FE ↔ backend)

After the wire-all on `chore/openapi-live-sync`, every operation except `/health` and `/ready` has a FE caller. These items are still **blocked on backend fields or a product UI**, not on missing hooks.

Update this list when an item ships. Pair with [mobile-api-board-audit.md](./mobile-api-board-audit.md) for board status.

## Backend

| #   | Need                                                                                      | Why FE is stuck                                                                  | Owner ask                                                              |
| --- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Learner `course_id` on access, enrollment, home, or search bootstrap                      | `GET /me/search` requires `course_id`; Search tab stays gated                    | Expose one stable course id for the signed-in student                  |
| 2   | Practice candidates (or first-minute) with `question_id` + revision (and stems / choices) | Phone cannot build `PUT /me/daily-sets/{day}` or submit answers from ideas alone | Content pack / candidate shape that includes answerable questions      |
| 3   | Document kind registry (list or docs)                                                     | `POST /documents` takes a free string; school UI cannot guess kinds              | Publish allowed kinds (or a list endpoint) for school progress exports |
| 4   | Activities list (or course-scoped activity tree)                                          | Archive / visibility / reorder need ids; admin tools are id-entry only           | List or embed activity ids where staff already work                    |
| 5   | Catalog rest-day / final-exam ids on `GET …/catalog/…/rest-days`                          | Delete UI needs the create response id; catalog rows have no id                  | Return `id` (and kind) on catalog rest-day reads                       |

## Frontend (after backend or content pack)

| #   | Surface                  | Status today                          | Next step                                                             |
| --- | ------------------------ | ------------------------------------- | --------------------------------------------------------------------- |
| A   | Search tab               | Empty gate + `LiveSearchScreen` ready | Pass `course_id` into `LiveSearchScreen`                              |
| B   | Home Today answer flow   | Reveal / guess-first / tomorrow only  | Wire answers, attempts, quick-check, put-set, extras when stems exist |
| C   | Admin Content tools      | Id-entry panels + ApiNote             | Replace with place-aware editors when lists exist                     |
| D   | School Progress document | Kind field + ApiNote                  | Prefill / select from registered kinds                                |

## Intentionally skipped

- `GET /health`, `GET /ready` — ops only; not app product surfaces.
