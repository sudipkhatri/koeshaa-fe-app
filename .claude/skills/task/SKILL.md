---
name: task
description: Run a frontend task end to end (e.g. /task KSH-123 or a plain request). Plans with the Opus planner, builds with Sonnet lane agents, then tests, docs and verify, with a stop for the developer's OK on the plan. Use when the developer starts a task.
---

# Frontend task pipeline

Argument: a board key `KSH-n` or a short request. CLAUDE.md and AGENTS.md rules are binding. Never commit or push unless asked.

1. **Branch.** `git fetch origin dev`, then `git switch -c <KSH-n-slug or feat/slug> origin/dev`.
2. **Plan (Opus).** Run the **planner** agent with the task and the issue text. It writes `docs/plans/<key-or-slug>.md`. Show the plan in short. Take recommended answers for technical choices; ask the developer only product decisions. **Stop for the developer's OK** unless they already said to go ahead.
3. **Build (Sonnet).** Run **web-dev** and/or **mobile-dev** with the plan path, in the plan's order (parallel only when the lanes touch different files). If the backend API changed, run `update-api-client` first. One status line after each lane.
4. **Test.** Run **test-writer** for gaps the lanes left; `npm run verify` must be green. Route failures back to the lane agent that owns the file.
5. **Docs.** Run **docs-writer**; add the Unreleased release-notes entry.
6. **Report.** What changed, verify results, browser/simulator checks, measurements, anything skipped. Remind the developer that `/review` is theirs to run.

Every agent applies the principles in `frontend-standards/references/architecture.md` § Principles (SOLID, DRY, ACID-minded data).
