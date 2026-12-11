# Architecture

```
apps/web  ─┐                     ┌─ packages/api-client  (generated from the backend's OpenAPI)
           ├─ import ──────────▶ ├─ packages/core        (envelope, errors, validation, identifiers)
apps/mobile┘                     ├─ packages/i18n        (Nepali, English)
                                 └─ packages/tokens      (design tokens)
```

- **Web** (`apps/web`, Next.js): public pages render on the server; signed-in areas (teacher portal, admin, school portal, parent web) render on the client and call the backend directly ([ADR 0003](../adr/0003-session-tokens-web-and-mobile.md)). The public home page explains the product for students, parents and schools. The admin area at `/admin` covers school leads, schools, platform settings, notification webhooks, the delivery log, and site pages. The school staff portal at `/school` covers Overview, People and School details for organisations the person belongs to (`GET /api/v1/me/schools`). `/schools` is the public enquiry form.
- **Mobile** (`apps/mobile`, Expo): the student and parent apps, Android first, built to work offline.
- **Packages** hold everything both apps need to agree on. Screens are not shared ([ADR 0001](../adr/0001-monorepo-web-and-mobile.md)).
- **Backend contract**: the OpenAPI snapshot in `packages/api-client` ([ADR 0002](../adr/0002-generated-api-client.md)).

Inside each app, routes live in `src/app/` and only compose feature code from `src/features/<feature>/`; see the [architecture standard](../../.claude/skills/frontend-standards/references/architecture.md).

**Web UI layers:** `components/ui` holds primitives and composed patterns (including TanStack-backed data tables). Features own screens, column defs and Zustand table stores. Server data stays in TanStack Query; session stays in the session provider ([ADR 0006](../adr/0006-web-client-stack-table-state-motion.md)).

**Web feature folders** (`apps/web/src/features/`): one folder per domain. The admin console is split into `admin` (shell: frame, navigation, Overview, view-session), `accounts`, `access` (roles and grants), `content` (content, questions, pools), `curriculum` (years, grades, streams, subjects), `releases`, `organisations`, `school-leads`, `settings`, `site-pages`, `webhooks` (webhooks and the delivery log), `duplicates` and `change-requests`. Outside the admin console: `school-portal` (school staff portal), `schools` (public enquiry form), `home` (public pages), `drive` (file storage), `account` (staff account pages) and `session` (sign-in and session). Shared helpers that are not domain logic live in `lib/` (`format.ts`, `pagination.ts`). Admin page chrome and admin-styled building blocks (`AdminPage`, `AdminButton`, `AdminTextInput`, `Panel`, `QueryGate`) live in `components/admin/`; `components/ui/` stays free of admin styling. "View as" (view-session) belongs to `accounts`.

Each feature exposes a public `index.ts`. Other features and routes import only `@/features/<name>`; inside a feature, files import each other with `./`. `components/ui` never imports a feature. ESLint enforces these boundaries (`no-restricted-imports` and `import/no-cycle` in `apps/web/eslint.config.mjs`): dependencies run one way, `admin` (shell) → domain features → `components/` → packages. Features are flat folders; `components/` may use `../` between its own subfolders (for example `ui/data-table` uses `ui/Button`).

## Console look (admin and school portal)

The staff consoles share one visual system, from the approved design canvas (https://claude.ai/artifact/KkR95MdDndFggtkDHSMJWh). Colours come from the `admin.*` tokens in `packages/tokens` (page, surface, chip, brand-soft, ok/warn/bad tints), and elevation from `consoleShadow` (`shadow-soft` for cards, `shadow-menu` for menus and popovers, `shadow-panel` for side panels and dialogs). Cards have no borders. `AdminPage` and `SchoolPage` keep the top bar, page header card and footer fixed and scroll only the content. Tables use the shared kit in `components/ui/data-table`, with the toolbar in its own card above the table so its actions stay visible in loading and empty states. Create, edit and detail views open in `OffCanvas`; destructive actions use a `Modal`.
