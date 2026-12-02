# ADR 0006: Web client stack — Zustand, TanStack Table, Motion

- Status: Accepted
- Date: 2026-12-02

## Context

Admin and school lists need pagination, sorting and search that can grow with the API. Feature folders were duplicating table chrome, and client UI state (page size, cursor stacks, sort) lived in ad-hoc `useState`. Industry practice for React/Next product UIs separates server cache (TanStack Query), forms (RHF + zod), and a small client store; headless tables keep design-system markup; Motion covers state-driven animation only.

## Decision

On **web** (`apps/web`):

1. **Zustand** — domain stores for cross-control client UI (table page size, cursors, sort, search draft). Never server entities or tokens.
2. **TanStack Table** — headless table logic inside `components/ui/data-table`, styled with tokens. Server lists use `manualPagination` (and later `manualSorting` / `manualFiltering` when the API supports them). No AG Grid unless a spreadsheet product need appears.
3. **`motion` (`motion/react`)** — leaf `"use client"` helpers (e.g. `FadeIn`) for exit/layout/state-driven motion. CSS/Tailwind for hover and focus.

Legacy admin `DataTable` / `TablePager` remain until each screen is migrated. Session stays on the existing provider.

## Consequences

- Standards in `.claude/skills/frontend-standards/references/{react,architecture,performance,styling}.md` document the stack.
- First migration: School leads. Remaining tables migrate when touched.
- Bundle cost: report route sizes when deps change; prefer CSS over Motion where possible.
