# React

Applies to both apps (React 19, React Compiler enabled on mobile; check before relying on it on web).

## Components

- Function components only. One component per file for anything exported; small private helpers may share the file.
- Components render; hooks hold logic. A component over ~150 lines or with more than a few `useState`/`useEffect` calls moves logic into a hook.
- Props are typed explicitly; prefer narrow props over passing whole API objects down many levels.
- No business rules in components (who may see what, prices, eligibility): they come from the API or a tested function.

## State

| Kind                                | Where                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| Server data                         | TanStack Query (`data-fetching.md`); never copied into `useState` or Zustand               |
| Form state                          | The form library (`forms.md`)                                                              |
| Local UI state (open, selected tab) | `useState` / `useReducer` in the component                                                 |
| Session (signed-in user, tokens)    | One session provider in `lib/` — never Zustand                                             |
| Cross-feature / table client UI     | **Zustand** domain stores (page size, cursor stack, sort, search draft, selection, chrome) |
| Bookmarkable list filters           | Prefer URL search params when a view must be shareable; Zustand is fine until then         |

### Zustand rules (web)

- One small store per domain (`schoolLeadsTableStore`), not one app-wide mega-store.
- Select with narrow selectors (`useStore((s) => s.pageSize)`); never subscribe to the whole store in hot trees.
- Never put API entities, tokens, or Query cache into Zustand.
- Do not use Redux Toolkit unless a future multi-team need for middleware/time-travel appears.

## Hooks and effects

- Follow the Rules of Hooks (lint enforced).
- `useEffect` only to sync with something outside React (subscriptions, timers, native APIs). Never for deriving state or for data fetching.
- Every effect that subscribes cleans up.
- Do not add `useMemo`/`useCallback` by default; the React Compiler handles most cases. Add them only with a measured reason.

## Lists and keys

- Keys are stable ids from the data, never array indexes for lists that change.
- Long lists are virtualised (`performance.md`).

## Data tables (web)

Extensible admin/school tables use **TanStack Table v9** (headless) inside `components/ui` shells — not AG Grid unless a product need for spreadsheet features appears.

- Register only needed features via `tableFeatures({ rowSortingFeature, … })` (see `dataTableFeatures`); use `useTable` + `createColumnHelper<typeof features, Row>()`.
- Column defs are typed; markup and tokens stay in our components (`DataTableShell`, headers, cells, `TablePager`).
- Server-backed lists: keep pagination in Query + Zustand (cursor/offset); enable `manualSorting` / `manualFiltering` when the API supports those params.
- Client-only sort on the current page is allowed until the API supports sort; do not load-all to fake global sort.
- Feature screens own column defs and the Zustand table store; they do not re-implement table chrome.
- Table fetch feedback: pass `fetching` to `DataTable` (CSS opacity + `aria-busy`). Do not wrap the whole grid in `FadeIn` on page/cursor changes.

## Motion (web)

- Prefer CSS / Tailwind for hover, focus, spinners, and table fetch/sort affordances.
- Use **`motion`** (`motion/react`) only for state-driven, exit, layout or gesture motion, in leaf `"use client"` components — not as default table chrome.
- Respect `prefers-reduced-motion`. Do not wrap whole routes in Motion.
