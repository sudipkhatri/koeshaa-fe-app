# OpenAPI follow-ups (FE ↔ backend)

After the wire-all on `chore/openapi-live-sync`, every operation except `/health` and `/ready` has a FE caller. These items are still **blocked on backend fields or a product UI**, not on missing hooks.

Update this list when an item ships. Pair with [mobile-api-board-audit.md](./mobile-api-board-audit.md) for board status.

## Backend

| #   | Need                                                                 | Why FE is stuck                                                                                                                                                                                                                                                                                                                                                                    | Owner ask                                                              |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Learner `course_id` on access, enrollment, home, or search bootstrap | `GET /me/search` requires `course_id`; Search tab stays gated                                                                                                                                                                                                                                                                                                                      | Expose one stable course id for the signed-in student                  |
| 2   | Practice fields the phone still cannot invent                        | First-minute choices can be shown and marked seen. Storing the choice needs an `AnswerIn.context` for first-minute. Candidates have no `question_id`, revision, stem, or choices, so today’s set cannot be built. Stored cards have no stem or choices. Exam quizzes have `activity_id` but not `question_ids`. Exercise items have no revision. Quick check accepts a score only. | Send those fields, then the existing hooks can run                     |
| 3   | Document kind registry (list or docs)                                | `POST /documents` takes a free string; school UI cannot guess kinds                                                                                                                                                                                                                                                                                                                | Publish allowed kinds (or a list endpoint) for school progress exports |
| 4   | Activities list (or course-scoped activity tree)                     | Archive / visibility / reorder need ids; admin tools are id-entry only                                                                                                                                                                                                                                                                                                             | List or embed activity ids where staff already work                    |
| 5   | Catalog rest-day / final-exam ids on `GET …/catalog/…/rest-days`     | Delete UI needs the create response id; catalog rows have no id                                                                                                                                                                                                                                                                                                                    | Return `id` (and kind) on catalog rest-day reads                       |

## Frontend (after backend or content pack)

| #   | Surface                  | Status today                                                                                                             | Next step                                         |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| A   | Search tab               | Empty gate. Copy names that access, enrolment and home do not send `course_id`                                           | Pass `course_id` into `LiveSearchScreen`          |
| B   | Home Today answer flow   | First-minute choices call guess-first-shown. Reveal and tomorrow stay. Answers, attempts, put-set and extras stay unused | Wire those writes when the fields in row 2 exist  |
| C   | Admin Content tools      | Id-entry panels + ApiNote                                                                                                | Replace with place-aware editors when lists exist |
| D   | School Progress document | Kind field + ApiNote                                                                                                     | Prefill / select from registered kinds            |

## Intentionally skipped

- `GET /health`, `GET /ready` — ops only; not app product surfaces.
- `GET /api/v1/notifications/stream` — React Native fetch cannot read a streamed body. The alerts list refreshes when the app returns to the foreground.
- `PUT /api/v1/me/dashboard-layout` — Settings can load and reset a layout. Saving one waits for a widget list. There is no layout editor.
