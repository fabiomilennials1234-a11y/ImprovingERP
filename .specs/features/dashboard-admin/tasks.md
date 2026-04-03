# Dashboard Admin Tasks

**Design**: `.specs/features/dashboard-admin/design.md`
**Status**: Draft

---

## Execution Plan

### Phase 1: Foundation (Sequential)

```
T1 → T2
```

### Phase 2: Components (Parallel)

```
       ┌→ T3 [P] ─┐
T2 ──→ ┼→ T4 [P] ─┼──→ T7
       ├→ T5 [P] ─┤
       └→ T6 [P] ─┘
```

### Phase 3: Integration (Sequential)

```
T7 → T8
```

---

## Task Breakdown

### T1: Create types and metrics library

**What**: Define Period, DashboardMetrics, PipelineBreakdownData types and implement deriveDashboardMetrics pure function with unit tests.
**Where**: `src/features/dashboard/types.ts`, `src/features/dashboard/lib/metrics.ts`, `src/features/dashboard/lib/__tests__/metrics.test.ts`
**Depends on**: None
**Reuses**: `KanbanCardWithRelations` from `src/features/pipelines/shared/types.ts`, `PIPELINE_CONFIGS` + `getPipelineColumns` from `config.ts`, `calcSlaStatus` from `sla.ts`
**Requirement**: DASH-01, DASH-02, DASH-05

**Done when**:
- [ ] `Period`, `DashboardMetrics`, `PipelineBreakdownData`, `StageBreakdown` types defined
- [ ] `deriveDashboardMetrics(cards, period)` computes: total, slaOk, slaAtRisk, slaOverdue, throughput, compliance, pipelineBreakdown, urgentCards
- [ ] Unit tests cover: empty cards, mixed SLA statuses, throughput within/outside period, compliance with 0 completions returns null, pipeline breakdown with multiple stages, urgent cards sorted overdue-first
- [ ] Gate check passes: `pnpm test`
- [ ] Test count: >= 8 tests pass

**Tests**: unit
**Gate**: quick
**Commit**: `feat(dashboard): add types and metrics derivation with tests`

---

### T2: Create useDashboardStats hook

**What**: Query all kanban cards across pipelines with project+client joins, subscribe to Realtime for live updates.
**Where**: `src/features/dashboard/hooks/use-dashboard-stats.ts`
**Depends on**: T1
**Reuses**: Query pattern from `src/features/pipelines/shared/hooks/use-kanban-cards.ts`, Realtime subscription pattern

**Done when**:
- [ ] Hook fetches all kanban_cards (no pipeline filter) with project(id, title, client_id, cycle_number, client(id, name)) and assignee joins
- [ ] Returns typed `KanbanCardWithRelations[]`
- [ ] Subscribes to `kanban_cards` Realtime channel, invalidates query on INSERT/UPDATE/DELETE
- [ ] Query key includes period for cache separation
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (hook — no unit test infrastructure for React hooks)
**Gate**: quick
**Commit**: `feat(dashboard): add useDashboardStats hook with Realtime`

---

### T3: Create StatCard component [P]

**What**: Presentational KPI card showing label, value, percentage, and color variant.
**Where**: `src/features/dashboard/components/stat-card.tsx`
**Depends on**: T2
**Reuses**: Design tokens from globals.css (surface-raised, semantic colors), cn() utility
**Requirement**: DASH-01

**Done when**:
- [ ] Component renders label, value number, and percentage text
- [ ] Supports variants: `default`, `success`, `warning`, `danger` with corresponding color tokens
- [ ] Percentage shows "X% do total" or hides when total is 0
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component — no component test infrastructure)
**Gate**: quick
**Commit**: `feat(dashboard): add StatCard component`

---

### T4: Create PipelineBreakdownBar component [P]

**What**: Horizontal stacked bar showing card count per stage, colored by SLA status, with tooltips.
**Where**: `src/features/dashboard/components/pipeline-breakdown-bar.tsx`
**Depends on**: T2
**Reuses**: SLA color tokens, Radix Tooltip (`@radix-ui/react-tooltip` already installed), PIPELINE_CONFIGS for labels
**Requirement**: DASH-02

**Done when**:
- [ ] Renders pipeline label and horizontal bar
- [ ] Bar segments sized by percentage (CSS width %)
- [ ] Each segment colored by dominant SLA status in that stage
- [ ] Radix Tooltip on hover shows stage name + card count
- [ ] Empty pipeline shows "Nenhum card" label
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(dashboard): add PipelineBreakdownBar component`

---

### T5: Create UrgentCardsList component [P]

**What**: Scrollable list of at-risk and overdue cards with client name, project title, pipeline, stage, SLA badge, and time info. Fires onCardClick callback.
**Where**: `src/features/dashboard/components/urgent-cards-list.tsx`
**Depends on**: T2
**Reuses**: SLA color tokens, `formatTimeRemaining` from sla.ts, `KanbanCardWithRelations` type
**Requirement**: DASH-03

**Done when**:
- [ ] Renders list of cards with: client name, project title, pipeline badge, stage label, SLA status badge, time remaining/overdue
- [ ] List sorted: overdue first, then at-risk
- [ ] Max height with overflow-y-auto scroll
- [ ] Each row clickable, calls `onCardClick(card)`
- [ ] Empty state shows success-colored "Nenhum card urgente" message
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(dashboard): add UrgentCardsList component`

---

### T6: Create PeriodSelector component [P]

**What**: Toggle group for 7d / 30d / 90d period selection.
**Where**: `src/features/dashboard/components/period-selector.tsx`
**Depends on**: T2
**Reuses**: Design tokens, Period type from T1
**Requirement**: DASH-04

**Done when**:
- [ ] Renders 3 buttons: "7d", "30d", "90d"
- [ ] Active button has accent styling, inactive has surface styling
- [ ] Calls `onChange(period)` on click
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(dashboard): add PeriodSelector component`

---

### T7: Create DashboardPage and wire components

**What**: Page component that orchestrates all dashboard components, manages period state and CardDetailSheet drill-down.
**Where**: `src/features/dashboard/dashboard-page.tsx`
**Depends on**: T3, T4, T5, T6
**Reuses**: `CardDetailSheet` from `src/features/pipelines/shared/components/card-detail-sheet.tsx`, `deriveDashboardMetrics` from T1
**Requirement**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05

**Done when**:
- [ ] Page renders: header with title + PeriodSelector, 4 StatCards row, 3 PipelineBreakdownBars, UrgentCardsList
- [ ] Period state (default 30d) drives metrics computation
- [ ] Clicking urgent card opens CardDetailSheet side panel
- [ ] Loading state shows spinner
- [ ] Error state shows message + retry
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (page component)
**Gate**: quick
**Commit**: `feat(dashboard): add DashboardPage with all components wired`

---

### T8: Wire DashboardPage to router and final verification

**What**: Replace PageShell at `/` with DashboardPage, run full build gate.
**Where**: `src/app/router.tsx` (modify)
**Depends on**: T7
**Reuses**: Router pattern from existing pipeline routes
**Requirement**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05

**Done when**:
- [ ] Route `/` renders `<DashboardPage />` instead of `<PageShell title="Dashboard" />`
- [ ] Import added for DashboardPage
- [ ] Gate check passes: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- [ ] Test count: >= 22 tests pass (14 existing + 8 new metrics tests)

**Tests**: none (router config)
**Gate**: build
**Commit**: `feat(dashboard): wire DashboardPage to root route`

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2

Phase 2 (Parallel):
  T2 complete, then:
    ├── T3 [P]  StatCard
    ├── T4 [P]  PipelineBreakdownBar
    ├── T5 [P]  UrgentCardsList     } Can run simultaneously
    └── T6 [P]  PeriodSelector

Phase 3 (Sequential):
  T3, T4, T5, T6 complete, then:
    T7 ──→ T8
```

---

## Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: Types + metrics lib + tests | 3 files, 1 concept (metrics) | ✅ Granular (cohesive unit) |
| T2: useDashboardStats hook | 1 hook | ✅ Granular |
| T3: StatCard | 1 component | ✅ Granular |
| T4: PipelineBreakdownBar | 1 component | ✅ Granular |
| T5: UrgentCardsList | 1 component | ✅ Granular |
| T6: PeriodSelector | 1 component | ✅ Granular |
| T7: DashboardPage | 1 page component | ✅ Granular |
| T8: Router wiring + build gate | 1 file change + verification | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | Start of Phase 1 | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T2 | T2 → T4 | ✅ Match |
| T5 | T2 | T2 → T5 | ✅ Match |
| T6 | T2 | T2 → T6 | ✅ Match |
| T7 | T3, T4, T5, T6 | T3,T4,T5,T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer | Matrix Requires | Task Says | Status |
|------|-----------|-----------------|-----------|--------|
| T1 | Pure logic (metrics.ts) | unit | unit | ✅ OK |
| T2 | React hook | none | none | ✅ OK |
| T3 | React component | none | none | ✅ OK |
| T4 | React component | none | none | ✅ OK |
| T5 | React component | none | none | ✅ OK |
| T6 | React component | none | none | ✅ OK |
| T7 | React component | none | none | ✅ OK |
| T8 | Router config | none | none | ✅ OK |
