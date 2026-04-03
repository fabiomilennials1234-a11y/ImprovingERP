# State

**Last updated:** 2026-04-03

## Active Work

- **Branch:** `feat/kanban-pipelines` — pipelines complete, uncommitted auth refactor + clients work
- **Next up:** Commit pending work, then Clients + Onboarding feature completion

## Decisions

- **D1 (2026-04-01):** Config-driven pipeline architecture instead of per-pipeline components. One `PIPELINE_CONFIGS` map drives all three boards.
- **D2 (2026-04-01):** SLA calculated client-side at render time (pure functions). Server-side cron for production TBD.
- **D3 (2026-04-01):** Realtime via Supabase channel subscriptions that invalidate TanStack Query cache (not direct state updates).
- **D4 (2026-04-03):** Using tlc-spec-driven methodology for all remaining features.

## Blockers

None currently.

## Lessons

- **L1:** Pipeline config map + shared components was the right call — adding a new pipeline stage is a one-line config change.
- **L2:** Supabase Realtime + TanStack Query cache invalidation works well for live board updates.

## Deferred Ideas

- Error boundary (see CONCERNS.md C1)
- E2E tests with Playwright (see CONCERNS.md C2)
- Server-side SLA enforcement via Edge Functions / pg_cron (see CONCERNS.md C5)
- Template de projetos recorrentes (auto-criacao mensal de cards)

## Preferences

- Faster models work well for: validation, state updates, session handoff
