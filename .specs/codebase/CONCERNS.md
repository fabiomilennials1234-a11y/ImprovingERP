# Concerns

**Analyzed:** 2026-04-03

## C1: No Global Error Boundary

**Severity:** Medium
**Location:** `src/app/providers.tsx`
**Evidence:** No React Error Boundary wrapping the app. Unhandled errors crash the entire SPA.
**Fix:** Add `react-error-boundary` with a fallback UI at the `Providers` level.

## C2: No E2E or Integration Tests

**Severity:** Medium
**Location:** Project-wide
**Evidence:** Only `sla.test.ts` exists. No component tests, no hook tests, no E2E.
**Fix:** Add Playwright for E2E. Consider React Testing Library for critical hook/component tests. Priority: auth flow, kanban drag-and-drop, approval flow.

## C3: Uncommitted Work on Branch

**Severity:** Low
**Location:** `src/features/auth/`, `src/features/clients/`, `supabase/`
**Evidence:** `git status` shows 6 modified files + untracked client components. Mix of auth refactoring, schema tweaks, and new feature code in same uncommitted batch.
**Fix:** Commit in atomic chunks: auth refactor, schema changes, clients feature.

## C4: Supabase Config Safety

**Severity:** Low
**Location:** `.env` is tracked but `.gitignore` excludes it. `supabase/config.toml` has local dev overrides.
**Evidence:** `.env` file exists in working directory with real keys.
**Fix:** Verify `.env` is in `.gitignore`. Never commit production keys.

## C5: Missing Supabase Edge Functions for SLA Enforcement

**Severity:** Medium
**Location:** SLA status is calculated client-side (`src/features/pipelines/shared/lib/sla.ts`)
**Evidence:** SLA status depends on client calculating `calcSlaStatus()` at render time. No server-side cron to update `sla_status` column or send notifications.
**Fix:** Add Supabase Edge Function or pg_cron job to periodically update SLA statuses and trigger notifications.

## C6: PageShell Placeholder Pages

**Severity:** Low
**Location:** `src/app/router.tsx:175-186`
**Evidence:** 7 routes render generic "Em construcao" placeholder. Dashboard, Agenda, Portal, Warnings, Financial, Notifications all need implementation.
**Fix:** This is expected during incremental development. Track in ROADMAP.md.
