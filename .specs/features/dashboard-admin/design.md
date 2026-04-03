# Dashboard Admin Design

**Spec**: `.specs/features/dashboard-admin/spec.md`
**Context**: `.specs/features/dashboard-admin/context.md`
**Status**: Draft

---

## Architecture Overview

```
DashboardPage
├── useDashboardStats(period)        → TanStack Query + Realtime
├── PeriodSelector                   → Zustand or local state
├── StatCards (4x)                   → Pure presentational
├── PipelineBreakdown (3x bars)      → Pure presentational + tooltips
├── UrgentCardsList                  → Clickable rows
│   └── CardDetailSheet              → Reused from pipelines/shared
└── Supabase queries
    ├── kanban_cards (all pipelines, real-time)
    ├── projects + clients (joins)
    └── completed cards in period (throughput/compliance)
```

Data flows top-down: one main hook (`useDashboardStats`) fetches all data, period selector filters derived metrics. Realtime subscription on `kanban_cards` invalidates the cache.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| CardDetailSheet | `src/features/pipelines/shared/components/card-detail-sheet.tsx` | Import directly for drill-down side panel |
| KanbanCardWithRelations type | `src/features/pipelines/shared/types.ts` | Reuse for urgent cards list data shape |
| PIPELINE_CONFIGS | `src/features/pipelines/shared/config.ts` | Derive stage labels and order for breakdown bars |
| getPipelineColumns | `src/features/pipelines/shared/config.ts` | Get stage list per pipeline |
| calcSlaStatus, calcSlaProgress | `src/features/pipelines/shared/lib/sla.ts` | Reuse for real-time SLA recalculation |
| cn() | `src/shared/lib/cn.ts` | Conditional class merging |
| supabase | `src/shared/lib/supabase.ts` | Database queries |
| Design tokens | `src/styles/globals.css` | sla-ok, sla-at-risk, sla-overdue, surface, accent |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Supabase Postgres | Query kanban_cards with project+client joins (same pattern as useKanbanCards) |
| Supabase Realtime | Subscribe to kanban_cards changes → invalidate dashboard query cache |
| TanStack Query | Cache dashboard data, period-keyed queries |
| TanStack Router | Dashboard at route `/`, no route params needed |

---

## Components

### DashboardPage

- **Purpose**: Page shell that orchestrates layout and data fetching
- **Location**: `src/features/dashboard/dashboard-page.tsx`
- **Interfaces**: No props (route component)
- **Dependencies**: useDashboardStats, all child components
- **Reuses**: Layout pattern from other page components

### PeriodSelector

- **Purpose**: Toggle between 7d / 30d / 90d periods
- **Location**: `src/features/dashboard/components/period-selector.tsx`
- **Interfaces**: `{ value: Period; onChange: (p: Period) => void }`
- **Dependencies**: None
- **Reuses**: Button styling from design system

### StatCard

- **Purpose**: Single KPI display (label, value, percentage, color)
- **Location**: `src/features/dashboard/components/stat-card.tsx`
- **Interfaces**: `{ label: string; value: number; total: number; variant: 'default' | 'success' | 'warning' | 'danger' }`
- **Dependencies**: None (pure presentational)
- **Reuses**: Design tokens (surface-raised, semantic colors)

### PipelineBreakdownBar

- **Purpose**: Horizontal stacked bar showing card distribution across stages for one pipeline
- **Location**: `src/features/dashboard/components/pipeline-breakdown-bar.tsx`
- **Interfaces**: `{ pipeline: PipelineType; stages: { key: string; label: string; count: number; slaBreakdown: { ok: number; atRisk: number; overdue: number } }[] }`
- **Dependencies**: PIPELINE_CONFIGS for stage labels
- **Reuses**: SLA color tokens, Radix Tooltip for hover

### UrgentCardsList

- **Purpose**: Scrollable list of at-risk and overdue cards with click-to-open detail
- **Location**: `src/features/dashboard/components/urgent-cards-list.tsx`
- **Interfaces**: `{ cards: KanbanCardWithRelations[]; onCardClick: (card: KanbanCardWithRelations) => void }`
- **Dependencies**: KanbanCardWithRelations type
- **Reuses**: SLA status badges from kanban-card, time formatting from sla.ts

### useDashboardStats (hook)

- **Purpose**: Fetch all cards across pipelines with project+client joins, subscribe to Realtime
- **Location**: `src/features/dashboard/hooks/use-dashboard-stats.ts`
- **Interfaces**: `useDashboardStats(period: Period) → { cards: KanbanCardWithRelations[]; isLoading; error }`
- **Dependencies**: supabase, TanStack Query
- **Reuses**: Same query pattern as useKanbanCards but without pipeline filter

### deriveDashboardMetrics (pure function)

- **Purpose**: Compute all derived metrics from raw cards + period
- **Location**: `src/features/dashboard/lib/metrics.ts`
- **Interfaces**: `deriveDashboardMetrics(cards: KanbanCardWithRelations[], period: Period) → DashboardMetrics`
- **Dependencies**: calcSlaStatus from sla.ts, PIPELINE_CONFIGS
- **Reuses**: SLA calculation logic
- **Note**: Pure function — testable without React/Supabase

---

## Data Models

### Period

```typescript
type Period = '7d' | '30d' | '90d'
```

### DashboardMetrics

```typescript
interface DashboardMetrics {
  total: number
  slaOk: number
  slaAtRisk: number
  slaOverdue: number
  throughput: number          // cards completed in period
  compliance: number | null   // % completed within SLA, null if no completions
  pipelineBreakdown: PipelineBreakdownData[]
  urgentCards: KanbanCardWithRelations[]
}

interface PipelineBreakdownData {
  pipeline: PipelineType
  label: string
  total: number
  stages: StageBreakdown[]
}

interface StageBreakdown {
  key: string
  label: string
  count: number
  slaOk: number
  slaAtRisk: number
  slaOverdue: number
}
```

No new database tables needed. All data derived from existing `kanban_cards` + `projects` + `clients`.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|---|---|---|
| Supabase query fails | Show error state with retry button | "Erro ao carregar dashboard" + retry |
| Realtime disconnects | TanStack Query stale data shown | Slightly outdated stats until reconnect |
| Zero cards in system | Show empty dashboard with "Nenhum card em producao" | Clean empty state |

---

## Tech Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Single query vs per-pipeline | Single query for all cards | Dashboard needs cross-pipeline view; one query is simpler and cheaper |
| Metrics computation | Pure function (metrics.ts) | Testable, no React dependency, recomputed on period change without refetch |
| Breakdown bar rendering | CSS width % with Radix Tooltip | No chart library needed for simple stacked bars, keeps bundle small |
| Side panel state | Local useState in DashboardPage | Simple, no Zustand needed for single selected card |

---

## File Map

### New files

| File | Responsibility |
|------|---------------|
| `src/features/dashboard/dashboard-page.tsx` | Page shell, layout, state orchestration |
| `src/features/dashboard/components/period-selector.tsx` | 7d/30d/90d toggle |
| `src/features/dashboard/components/stat-card.tsx` | Single KPI card |
| `src/features/dashboard/components/pipeline-breakdown-bar.tsx` | Stacked horizontal bar per pipeline |
| `src/features/dashboard/components/urgent-cards-list.tsx` | At-risk/overdue cards list |
| `src/features/dashboard/hooks/use-dashboard-stats.ts` | Query + Realtime hook |
| `src/features/dashboard/lib/metrics.ts` | Pure metrics derivation |
| `src/features/dashboard/lib/__tests__/metrics.test.ts` | Unit tests for metrics |
| `src/features/dashboard/types.ts` | Period, DashboardMetrics, PipelineBreakdownData |

### Modified files

| File | Change |
|------|--------|
| `src/app/router.tsx` | Import DashboardPage, replace PageShell at `/` |
