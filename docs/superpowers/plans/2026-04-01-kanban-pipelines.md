# Kanban Pipelines Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build three sequential Kanban pipeline boards (Redator → Filmmaker → Editor) with drag-and-drop, SLA tracking, approval flows, realtime sync, and automatic cross-pipeline transitions.

**Architecture:** Monolithic board component driven by a per-pipeline config map. Shared components (board, column, card, detail sheet) receive pipeline type and derive stages, labels, SLA rules, and approval configuration from a typed config object. Pure SLA logic is isolated for testability.

**Tech Stack:** React 19, TypeScript strict, TanStack Query v5 (cache + realtime invalidation), dnd-kit (drag-and-drop), Supabase (Postgres + Realtime), Tailwind CSS v4, Radix UI (dialog, tabs, select), Zustand (selected card state), date-fns, Vitest (SLA unit tests)

**Spec:** `docs/superpowers/specs/2026-04-01-kanban-pipelines-design.md`

---

## File Map

### New files

| File | Responsibility |
|------|---------------|
| `supabase/migrations/00002_pipeline_stages.sql` | Add missing stages to enums, add `stage_entered_at` column |
| `src/features/pipelines/shared/types.ts` | `StageConfig`, `PipelineConfig` interfaces |
| `src/features/pipelines/shared/config.ts` | `PIPELINE_CONFIGS` map with all stages, SLA, approvals, transitions |
| `src/features/pipelines/shared/lib/sla.ts` | Pure functions: `calcSlaStatus`, `calcSlaProgress`, `formatTimeRemaining` |
| `src/features/pipelines/shared/lib/__tests__/sla.test.ts` | Unit tests for SLA calculations |
| `src/features/pipelines/shared/hooks/use-kanban-cards.ts` | Query + Supabase Realtime subscription per pipeline |
| `src/features/pipelines/shared/hooks/use-move-card.ts` | Mutation: update stage + position + stage_entered_at |
| `src/features/pipelines/shared/hooks/use-card-approval.ts` | Mutation: approve/reject + move card accordingly |
| `src/features/pipelines/shared/hooks/use-auto-transition.ts` | Mutation: create card in next pipeline + complete current |
| `src/features/pipelines/shared/components/kanban-board.tsx` | Board shell: header, horizontal scroll container, DndContext |
| `src/features/pipelines/shared/components/kanban-column.tsx` | Column: header with label + count, SortableContext drop zone |
| `src/features/pipelines/shared/components/kanban-card.tsx` | Card: detailed variant with SLA bar, badges, approval buttons |
| `src/features/pipelines/shared/components/card-detail-sheet.tsx` | Side panel with tabs (detalhes, aprovações, atividade, justificativas) |
| `src/features/pipelines/shared/components/create-card-dialog.tsx` | Admin dialog to manually create a card |
| `src/features/pipelines/redator/redator-page.tsx` | `<KanbanBoard pipeline="redator" />` |
| `src/features/pipelines/filmmaker/filmmaker-page.tsx` | `<KanbanBoard pipeline="filmmaker" />` |
| `src/features/pipelines/editor/editor-page.tsx` | `<KanbanBoard pipeline="editor" />` |

### Modified files

| File | Change |
|------|--------|
| `src/shared/types/database.ts` | Update stage types, add `stage_entered_at` to `KanbanCard` |
| `src/shared/lib/constants.ts` | Remove old stage arrays/labels/SLA_DAYS, keep ROLE_LABELS and PIPELINE_LABELS |
| `src/app/router.tsx` | Import pipeline pages, replace PageShell for 3 pipeline routes |
| `src/features/clients/hooks.ts` | Update `useActivateClientPipeline` to set `stage_entered_at` |
| `package.json` | Add `vitest` dev dependency + test script |

---

## Task 1: Schema Migration + TypeScript Types

**Files:**
- Create: `supabase/migrations/00002_pipeline_stages.sql`
- Modify: `src/shared/types/database.ts:19-43`
- Modify: `src/shared/types/database.ts:94-109`
- Modify: `src/shared/lib/constants.ts`

- [ ] **Step 1: Write the migration SQL**

Create `supabase/migrations/00002_pipeline_stages.sql`:

```sql
-- ============================================================================
-- Improving — Pipeline Stages Update
-- ============================================================================
-- Adds missing approval/ajustes stages and stage_entered_at for SLA tracking.

-- ── Update RedatorStage values ──
-- Rename aprovado_gestor → aprovacao_gestor, add aprovacao_cliente
-- Postgres doesn't support renaming enum values directly, so we add the new ones.
-- The old 'aprovado_gestor' value becomes unused but cannot be removed from the enum.

alter type redator_stage add value if not exists 'aprovacao_gestor';
alter type redator_stage add value if not exists 'aprovacao_cliente';

-- ── Update FilmmakerStage values ──
alter type filmmaker_stage add value if not exists 'ajustes';
alter type filmmaker_stage add value if not exists 'aprovacao_gestor';

-- ── Update EditorStage values ──
alter type editor_stage add value if not exists 'aprovacao_gestor';
alter type editor_stage add value if not exists 'aprovacao_cliente';

-- ── Add stage_entered_at to kanban_cards ──
alter table public.kanban_cards
  add column if not exists stage_entered_at timestamptz not null default now();

-- ── Trigger to reset stage_entered_at on stage change ──
create or replace function public.reset_stage_entered_at()
returns trigger
language plpgsql
as $$
begin
  if new.stage is distinct from old.stage then
    new.stage_entered_at = now();
  end if;
  return new;
end;
$$;

create trigger kanban_cards_stage_entered_at
  before update on public.kanban_cards
  for each row execute function public.reset_stage_entered_at();
```

- [ ] **Step 2: Update TypeScript stage types in `database.ts`**

Replace lines 19-43 in `src/shared/types/database.ts` with:

```typescript
export type RedatorStage =
  | 'backlog'
  | 'a_fazer'
  | 'fazendo'
  | 'feito'
  | 'aprovacao_gestor'
  | 'aprovacao_cliente'
  | 'ajustes'

export type FilmmakerStage =
  | 'backlog'
  | 'marcando_captacao'
  | 'captacao_marcada'
  | 'captacao_remarcada'
  | 'decupagem'
  | 'subindo_drive'
  | 'pronto_para_edicao'
  | 'aprovacao_gestor'
  | 'ajustes'

export type EditorStage =
  | 'backlog'
  | 'a_fazer'
  | 'fazendo'
  | 'pronto'
  | 'aprovacao_gestor'
  | 'aprovacao_cliente'
  | 'aprovado'
  | 'ajustes'
```

- [ ] **Step 3: Add `stage_entered_at` to KanbanCard interface**

In `src/shared/types/database.ts`, add `stage_entered_at` to the `KanbanCard` interface after `block_reason`:

```typescript
export interface KanbanCard {
  id: string
  project_id: string
  pipeline_type: PipelineType
  stage: string
  position: number
  assignee_id: string | null
  started_at: string | null
  completed_at: string | null
  sla_deadline: string | null
  sla_status: SlaStatus
  is_blocked: boolean
  block_reason: string | null
  stage_entered_at: string
  created_at: string
  updated_at: string
}
```

- [ ] **Step 4: Clean up `constants.ts`**

Replace the entire contents of `src/shared/lib/constants.ts` with:

```typescript
import type { UserRole, PipelineType } from '@/shared/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
  cliente: 'Cliente',
}

export const PIPELINE_LABELS: Record<PipelineType, string> = {
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
}

export const SLA_AT_RISK_THRESHOLD = 0.8
export const MAX_RESCHEDULES = 2
export const RESCHEDULE_MIN_HOURS = 48
```

- [ ] **Step 5: Update `useActivateClientPipeline` to include `stage_entered_at`**

In `src/features/clients/hooks.ts`, update the kanban_cards insert in `useActivateClientPipeline` (around line 88):

```typescript
const { error: cardError } = await supabase
  .from('kanban_cards')
  .insert({
    project_id: project.id,
    pipeline_type: 'redator',
    stage: 'backlog',
    position: 0,
    sla_status: 'ok',
    started_at: new Date().toISOString(),
    stage_entered_at: new Date().toISOString(),
  })
```

- [ ] **Step 6: Verify types compile**

Run: `pnpm typecheck`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/00002_pipeline_stages.sql src/shared/types/database.ts src/shared/lib/constants.ts src/features/clients/hooks.ts
git commit -m "feat: update pipeline stages schema + TypeScript types

Add missing approval/ajustes stages to all pipelines. Add stage_entered_at
column with auto-reset trigger for per-stage SLA tracking."
```

---

## Task 2: Pipeline Config Map + Types

**Files:**
- Create: `src/features/pipelines/shared/types.ts`
- Create: `src/features/pipelines/shared/config.ts`

- [ ] **Step 1: Create pipeline types**

Create `src/features/pipelines/shared/types.ts`:

```typescript
import type { PipelineType } from '@/shared/types'

export interface StageConfig {
  key: string
  label: string
  slaHours: number
  approval?: {
    role: 'admin' | 'cliente'
    onReject: string
  }
  autoTransition?: {
    toPipeline: PipelineType
    toStage: string
  }
  isTerminal?: boolean
}

export interface PipelineConfig {
  type: PipelineType
  label: string
  stages: StageConfig[]
  ajustesStage: StageConfig
}

/** Card with joined project + client data for display */
export interface KanbanCardWithRelations {
  id: string
  project_id: string
  pipeline_type: PipelineType
  stage: string
  position: number
  assignee_id: string | null
  started_at: string | null
  completed_at: string | null
  sla_deadline: string | null
  sla_status: string
  is_blocked: boolean
  block_reason: string | null
  stage_entered_at: string
  created_at: string
  updated_at: string
  project: {
    id: string
    title: string
    client_id: string
    cycle_number: number
    client: {
      id: string
      name: string
    }
  }
  assignee: {
    id: string
    full_name: string
    avatar_url: string | null
  } | null
}

/** Cards grouped by stage key */
export type CardsByStage = Record<string, KanbanCardWithRelations[]>
```

- [ ] **Step 2: Create pipeline config map**

Create `src/features/pipelines/shared/config.ts`:

```typescript
import type { PipelineType } from '@/shared/types'
import type { PipelineConfig, StageConfig } from './types'

const REDATOR_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const REDATOR_CONFIG: PipelineConfig = {
  type: 'redator',
  label: 'Redator',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'a_fazer', label: 'A Fazer', slaHours: 48 },
    { key: 'fazendo', label: 'Fazendo', slaHours: 72 },
    {
      key: 'feito',
      label: 'Feito',
      slaHours: 24,
      approval: { role: 'admin', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovação Cliente',
      slaHours: 48,
      approval: { role: 'cliente', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_cliente',
      label: 'Aprovado',
      slaHours: 0,
      autoTransition: { toPipeline: 'filmmaker', toStage: 'backlog' },
    },
  ],
  ajustesStage: REDATOR_AJUSTES,
}

const FILMMAKER_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const FILMMAKER_CONFIG: PipelineConfig = {
  type: 'filmmaker',
  label: 'Filmmaker',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'marcando_captacao', label: 'Marcando Captação', slaHours: 48 },
    { key: 'captacao_marcada', label: 'Captação Marcada', slaHours: 0 },
    { key: 'captacao_remarcada', label: 'Captação Remarcada', slaHours: 48 },
    { key: 'decupagem', label: 'Decupagem', slaHours: 24 },
    { key: 'subindo_drive', label: 'Subindo Drive', slaHours: 12 },
    { key: 'pronto_para_edicao', label: 'Pronto p/ Edição', slaHours: 24, approval: { role: 'admin', onReject: 'ajustes' } },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovado',
      slaHours: 0,
      autoTransition: { toPipeline: 'editor', toStage: 'backlog' },
    },
  ],
  ajustesStage: FILMMAKER_AJUSTES,
}

const EDITOR_AJUSTES: StageConfig = {
  key: 'ajustes',
  label: 'Ajustes',
  slaHours: 24,
}

const EDITOR_CONFIG: PipelineConfig = {
  type: 'editor',
  label: 'Editor',
  stages: [
    { key: 'backlog', label: 'Backlog', slaHours: 0 },
    { key: 'a_fazer', label: 'A Fazer', slaHours: 48 },
    { key: 'fazendo', label: 'Fazendo', slaHours: 72 },
    {
      key: 'pronto',
      label: 'Pronto',
      slaHours: 24,
      approval: { role: 'admin', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_gestor',
      label: 'Aprovação Cliente',
      slaHours: 48,
      approval: { role: 'cliente', onReject: 'ajustes' },
    },
    {
      key: 'aprovacao_cliente',
      label: 'Aprovado Cliente',
      slaHours: 0,
    },
    {
      key: 'aprovado',
      label: 'Aprovado',
      slaHours: 0,
      isTerminal: true,
    },
  ],
  ajustesStage: EDITOR_AJUSTES,
}

export const PIPELINE_CONFIGS: Record<PipelineType, PipelineConfig> = {
  redator: REDATOR_CONFIG,
  filmmaker: FILMMAKER_CONFIG,
  editor: EDITOR_CONFIG,
}

/** Get all visible columns for a pipeline (stages + ajustes) */
export function getPipelineColumns(pipeline: PipelineType): StageConfig[] {
  const config = PIPELINE_CONFIGS[pipeline]
  return [...config.stages, config.ajustesStage]
}

/** Find the stage config for a given pipeline and stage key */
export function getStageConfig(pipeline: PipelineType, stageKey: string): StageConfig | undefined {
  const config = PIPELINE_CONFIGS[pipeline]
  if (stageKey === 'ajustes') return config.ajustesStage
  return config.stages.find((s) => s.key === stageKey)
}

/** Get the delivery stage that ajustes returns to (the stage before the first approval) */
export function getAjustesReturnStage(pipeline: PipelineType): string {
  const config = PIPELINE_CONFIGS[pipeline]
  const firstApprovalIndex = config.stages.findIndex((s) => s.approval)
  if (firstApprovalIndex === -1) return config.stages[0].key
  return config.stages[firstApprovalIndex].key
}
```

- [ ] **Step 3: Verify types compile**

Run: `pnpm typecheck`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add src/features/pipelines/shared/types.ts src/features/pipelines/shared/config.ts
git commit -m "feat: add pipeline config map and types

Define StageConfig/PipelineConfig interfaces and full config for all
3 pipelines including SLA hours, approval rules, and auto-transitions."
```

---

## Task 3: SLA Utility Library + Tests

**Files:**
- Create: `src/features/pipelines/shared/lib/sla.ts`
- Create: `src/features/pipelines/shared/lib/__tests__/sla.test.ts`
- Modify: `package.json` (add vitest)

- [ ] **Step 1: Install vitest**

Run: `pnpm add -D vitest`

Then add test script to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 2: Write failing SLA tests**

Create `src/features/pipelines/shared/lib/__tests__/sla.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../sla'

describe('calcSlaProgress', () => {
  it('returns 0 when stage just started', () => {
    const now = new Date()
    const stageEnteredAt = now.toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(0)
  })

  it('returns 0.5 when half the SLA has elapsed', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBeCloseTo(0.5)
  })

  it('returns 1 when SLA has fully elapsed', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(1)
  })

  it('returns value > 1 when overdue', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(1.5)
  })

  it('returns 0 when slaHours is 0 (no SLA)', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 10 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 0, now)).toBe(0)
  })
})

describe('calcSlaStatus', () => {
  it('returns ok when progress < 0.8', () => {
    expect(calcSlaStatus(0.5)).toBe('ok')
    expect(calcSlaStatus(0.79)).toBe('ok')
  })

  it('returns at_risk when progress >= 0.8 and < 1', () => {
    expect(calcSlaStatus(0.8)).toBe('at_risk')
    expect(calcSlaStatus(0.99)).toBe('at_risk')
  })

  it('returns overdue when progress >= 1', () => {
    expect(calcSlaStatus(1)).toBe('overdue')
    expect(calcSlaStatus(1.5)).toBe('overdue')
  })

  it('returns ok when progress is 0 (no SLA)', () => {
    expect(calcSlaStatus(0)).toBe('ok')
  })
})

describe('formatTimeRemaining', () => {
  it('formats days remaining', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
    // 48h SLA, 24h elapsed = 24h remaining = 1d
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('1d restantes')
  })

  it('formats hours remaining when less than a day', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 42 * 60 * 60 * 1000).toISOString()
    // 48h SLA, 42h elapsed = 6h remaining
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('6h restantes')
  })

  it('formats overdue time', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString()
    // 48h SLA, 72h elapsed = 24h overdue = 1d
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('Atrasado 1d')
  })

  it('formats singular hour remaining', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 47 * 60 * 60 * 1000).toISOString()
    // 48h SLA, 47h elapsed = 1h remaining
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('1h restante')
  })

  it('returns empty string when no SLA', () => {
    const now = new Date()
    expect(formatTimeRemaining(now.toISOString(), 0, now)).toBe('')
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `pnpm test`
Expected: FAIL — module `../sla` not found

- [ ] **Step 4: Implement SLA library**

Create `src/features/pipelines/shared/lib/sla.ts`:

```typescript
import type { SlaStatus } from '@/shared/types'

const AT_RISK_THRESHOLD = 0.8

/**
 * Calculate SLA progress as a fraction (0 = just started, 1 = deadline, >1 = overdue).
 * Returns 0 if slaHours is 0 (no SLA for this stage).
 */
export function calcSlaProgress(
  stageEnteredAt: string,
  slaHours: number,
  now: Date = new Date(),
): number {
  if (slaHours <= 0) return 0

  const entered = new Date(stageEnteredAt)
  const elapsedMs = now.getTime() - entered.getTime()
  const totalMs = slaHours * 60 * 60 * 1000

  return elapsedMs / totalMs
}

/**
 * Derive SLA status from progress fraction.
 */
export function calcSlaStatus(progress: number): SlaStatus {
  if (progress >= 1) return 'overdue'
  if (progress >= AT_RISK_THRESHOLD) return 'at_risk'
  return 'ok'
}

/**
 * Format time remaining as a human-readable string in Portuguese.
 * Returns empty string if no SLA (slaHours === 0).
 */
export function formatTimeRemaining(
  stageEnteredAt: string,
  slaHours: number,
  now: Date = new Date(),
): string {
  if (slaHours <= 0) return ''

  const entered = new Date(stageEnteredAt)
  const deadlineMs = entered.getTime() + slaHours * 60 * 60 * 1000
  const remainingMs = deadlineMs - now.getTime()

  if (remainingMs <= 0) {
    const overdueMs = Math.abs(remainingMs)
    return `Atrasado ${formatDuration(overdueMs)}`
  }

  const duration = formatDuration(remainingMs)
  const value = parseInt(duration, 10)
  return `${duration} restante${value !== 1 ? 's' : ''}`
}

function formatDuration(ms: number): string {
  const hours = Math.ceil(ms / (60 * 60 * 1000))
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `${days}d`
  }
  return `${hours}h`
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm test`
Expected: All 12 tests pass

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml src/features/pipelines/shared/lib/sla.ts src/features/pipelines/shared/lib/__tests__/sla.test.ts
git commit -m "feat: add SLA calculation library with tests

Pure functions for SLA progress, status derivation, and time remaining
formatting. 80% threshold for at_risk, 100% for overdue."
```

---

## Task 4: Kanban Query Hook with Realtime

**Files:**
- Create: `src/features/pipelines/shared/hooks/use-kanban-cards.ts`

- [ ] **Step 1: Create the query + realtime hook**

Create `src/features/pipelines/shared/hooks/use-kanban-cards.ts`:

```typescript
import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import type { KanbanCardWithRelations, CardsByStage } from '../types'
import { getPipelineColumns } from '../config'

const CARDS_KEY = (pipeline: PipelineType) => ['kanban_cards', pipeline] as const

export function useKanbanCards(pipeline: PipelineType) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: CARDS_KEY(pipeline),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .select(`
          *,
          project:projects!inner(
            id,
            title,
            client_id,
            cycle_number,
            client:clients!inner(id, name)
          ),
          assignee:users(id, full_name, avatar_url)
        `)
        .eq('pipeline_type', pipeline)
        .is('completed_at', null)
        .order('position', { ascending: true })

      if (error) throw error
      return data as unknown as KanbanCardWithRelations[]
    },
  })

  // Realtime subscription — invalidate cache on any change
  useEffect(() => {
    const channel = supabase
      .channel(`kanban_cards_${pipeline}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kanban_cards',
          filter: `pipeline_type=eq.${pipeline}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: CARDS_KEY(pipeline) })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [pipeline, queryClient])

  return query
}

/** Group flat card array into a Record keyed by stage */
export function groupCardsByStage(
  cards: KanbanCardWithRelations[],
  pipeline: PipelineType,
): CardsByStage {
  const columns = getPipelineColumns(pipeline)
  const grouped: CardsByStage = {}

  for (const col of columns) {
    grouped[col.key] = []
  }

  for (const card of cards) {
    if (grouped[card.stage]) {
      grouped[card.stage].push(card)
    }
  }

  return grouped
}
```

- [ ] **Step 2: Verify types compile**

Run: `pnpm typecheck`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add src/features/pipelines/shared/hooks/use-kanban-cards.ts
git commit -m "feat: add useKanbanCards hook with realtime subscription

Fetches cards with project/client/assignee relations, groups by stage,
and subscribes to Supabase Realtime for live updates."
```

---

## Task 5: Mutation Hooks (Move, Approval, Auto-Transition)

**Files:**
- Create: `src/features/pipelines/shared/hooks/use-move-card.ts`
- Create: `src/features/pipelines/shared/hooks/use-card-approval.ts`
- Create: `src/features/pipelines/shared/hooks/use-auto-transition.ts`

- [ ] **Step 1: Create useMoveCard hook**

Create `src/features/pipelines/shared/hooks/use-move-card.ts`:

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'

interface MoveCardInput {
  cardId: string
  toStage: string
  toPosition: number
  pipeline: PipelineType
}

export function useMoveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, toStage, toPosition }: MoveCardInput) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .update({
          stage: toStage,
          position: toPosition,
        })
        .eq('id', cardId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
    },
  })
}
```

- [ ] **Step 2: Create useCardApproval hook**

Create `src/features/pipelines/shared/hooks/use-card-approval.ts`:

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import { getStageConfig, PIPELINE_CONFIGS } from '../config'

interface ApproveInput {
  cardId: string
  cardStage: string
  pipeline: PipelineType
  feedback?: string
}

interface RejectInput {
  cardId: string
  cardStage: string
  pipeline: PipelineType
  feedback: string
}

export function useApproveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, pipeline, feedback }: ApproveInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)
      if (!stageConfig?.approval) throw new Error('Stage has no approval config')

      // 1. Insert approval record
      const { error: approvalError } = await supabase.from('approvals').insert({
        card_id: cardId,
        approver_role: stageConfig.approval.role,
        approver_id: (await supabase.auth.getUser()).data.user?.id,
        status: 'approved',
        feedback: feedback || null,
      })
      if (approvalError) throw approvalError

      // 2. Move card to next stage
      const config = PIPELINE_CONFIGS[pipeline]
      const currentIndex = config.stages.findIndex((s) => s.key === cardStage)
      const nextStage = config.stages[currentIndex + 1]

      if (!nextStage) throw new Error('No next stage after approval')

      const { error: moveError } = await supabase
        .from('kanban_cards')
        .update({ stage: nextStage.key, position: 0 })
        .eq('id', cardId)

      if (moveError) throw moveError

      return { nextStage }
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
      void queryClient.invalidateQueries({ queryKey: ['approvals'] })
    },
  })
}

export function useRejectCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, pipeline, feedback }: RejectInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)
      if (!stageConfig?.approval) throw new Error('Stage has no approval config')

      // 1. Insert rejection record
      const { error: approvalError } = await supabase.from('approvals').insert({
        card_id: cardId,
        approver_role: stageConfig.approval.role,
        approver_id: (await supabase.auth.getUser()).data.user?.id,
        status: 'rejected',
        feedback,
      })
      if (approvalError) throw approvalError

      // 2. Move card to ajustes
      const { error: moveError } = await supabase
        .from('kanban_cards')
        .update({ stage: stageConfig.approval.onReject, position: 0 })
        .eq('id', cardId)

      if (moveError) throw moveError
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
      void queryClient.invalidateQueries({ queryKey: ['approvals'] })
    },
  })
}
```

- [ ] **Step 3: Create useAutoTransition hook**

Create `src/features/pipelines/shared/hooks/use-auto-transition.ts`:

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import { getStageConfig } from '../config'

interface TransitionInput {
  cardId: string
  cardStage: string
  projectId: string
  pipeline: PipelineType
}

export function useAutoTransition() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, projectId, pipeline }: TransitionInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)

      if (stageConfig?.isTerminal) {
        // Editor final stage — complete the project
        const { error: cardError } = await supabase
          .from('kanban_cards')
          .update({ completed_at: new Date().toISOString() })
          .eq('id', cardId)
        if (cardError) throw cardError

        const { error: projectError } = await supabase
          .from('projects')
          .update({ status: 'completed' })
          .eq('id', projectId)
        if (projectError) throw projectError

        return { completed: true }
      }

      if (!stageConfig?.autoTransition) {
        throw new Error('Stage has no auto-transition config')
      }

      const { toPipeline, toStage } = stageConfig.autoTransition

      // 1. Mark current card as completed
      const { error: completeError } = await supabase
        .from('kanban_cards')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', cardId)
      if (completeError) throw completeError

      // 2. Create new card in next pipeline
      const { error: createError } = await supabase.from('kanban_cards').insert({
        project_id: projectId,
        pipeline_type: toPipeline,
        stage: toStage,
        position: 0,
        sla_status: 'ok',
        started_at: new Date().toISOString(),
        stage_entered_at: new Date().toISOString(),
      })
      if (createError) throw createError

      // 3. Update project to reflect new pipeline
      const roleMap: Record<PipelineType, string> = {
        redator: 'redator',
        filmmaker: 'filmmaker',
        editor: 'editor',
      }

      const { error: projectError } = await supabase
        .from('projects')
        .update({
          current_stage: toStage,
          current_assignee_role: roleMap[toPipeline],
        })
        .eq('id', projectId)
      if (projectError) throw projectError

      return { completed: false, toPipeline, toStage }
    },
    onSuccess: () => {
      // Invalidate all pipeline caches since transition crosses pipelines
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}
```

- [ ] **Step 4: Verify types compile**

Run: `pnpm typecheck`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add src/features/pipelines/shared/hooks/use-move-card.ts src/features/pipelines/shared/hooks/use-card-approval.ts src/features/pipelines/shared/hooks/use-auto-transition.ts
git commit -m "feat: add mutation hooks for card movement, approval, and auto-transition

useMoveCard handles drag-and-drop. useApproveCard/useRejectCard handle
approval flows. useAutoTransition creates cards in next pipeline."
```

---

## Task 6: KanbanBoard + KanbanColumn Components

**Files:**
- Create: `src/features/pipelines/shared/components/kanban-board.tsx`
- Create: `src/features/pipelines/shared/components/kanban-column.tsx`

- [ ] **Step 1: Create KanbanColumn component**

Create `src/features/pipelines/shared/components/kanban-column.tsx`:

```typescript
import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import type { StageConfig, KanbanCardWithRelations } from '../types'
import { KanbanCard } from './kanban-card'

interface KanbanColumnProps {
  stage: StageConfig
  cards: KanbanCardWithRelations[]
  pipeline: string
  isAdmin: boolean
  onCardClick: (card: KanbanCardWithRelations) => void
}

export function KanbanColumn({
  stage,
  cards,
  pipeline,
  isAdmin,
  onCardClick,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.key,
    data: { stage: stage.key },
  })

  const cardIds = cards.map((c) => c.id)

  return (
    <div className="flex w-[272px] shrink-0 flex-col">
      {/* Column header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-foreground-muted text-xs font-semibold uppercase tracking-wide">
            {stage.label}
          </span>
          <span className="bg-surface-raised text-foreground-subtle rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
            {cards.length}
          </span>
        </div>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 rounded-xl p-2 transition-colors ${
          isOver ? 'bg-accent-muted' : 'bg-surface'
        }`}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <KanbanCard
              key={card.id}
              card={card}
              stageConfig={stage}
              pipeline={pipeline}
              isAdmin={isAdmin}
              onClick={() => onCardClick(card)}
            />
          ))}
        </SortableContext>

        {cards.length === 0 && (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-border py-8">
            <span className="text-foreground-subtle text-xs">Vazio</span>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create KanbanBoard component**

Create `src/features/pipelines/shared/components/kanban-board.tsx`:

```typescript
import { useState, useCallback, useMemo } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { Loader2, Plus } from 'lucide-react'
import type { PipelineType } from '@/shared/types'
import { useHasRole } from '@/features/auth/hooks'
import { getPipelineColumns, PIPELINE_CONFIGS } from '../config'
import { useKanbanCards, groupCardsByStage } from '../hooks/use-kanban-cards'
import { useMoveCard } from '../hooks/use-move-card'
import type { KanbanCardWithRelations } from '../types'
import { KanbanColumn } from './kanban-column'
import { KanbanCard } from './kanban-card'
import { CardDetailSheet } from './card-detail-sheet'
import { CreateCardDialog } from './create-card-dialog'

interface KanbanBoardProps {
  pipeline: PipelineType
}

export function KanbanBoard({ pipeline }: KanbanBoardProps) {
  const { data: cards, isLoading, error } = useKanbanCards(pipeline)
  const moveCard = useMoveCard()
  const isAdmin = useHasRole('admin')
  const config = PIPELINE_CONFIGS[pipeline]
  const columns = getPipelineColumns(pipeline)

  const [activeCard, setActiveCard] = useState<KanbanCardWithRelations | null>(null)
  const [selectedCard, setSelectedCard] = useState<KanbanCardWithRelations | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const cardsByStage = useMemo(
    () => (cards ? groupCardsByStage(cards, pipeline) : {}),
    [cards, pipeline],
  )

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const card = cards?.find((c) => c.id === event.active.id)
      if (card?.is_blocked && !isAdmin) return
      setActiveCard(card ?? null)
    },
    [cards, isAdmin],
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveCard(null)
      const { active, over } = event
      if (!over || !cards) return

      const cardId = active.id as string
      const card = cards.find((c) => c.id === cardId)
      if (!card) return

      // Blocked cards can't be moved (unless admin)
      if (card.is_blocked && !isAdmin) return

      // Determine target stage
      const targetStage = (over.data?.current?.stage as string) ?? card.stage

      // Calculate new position
      const targetCards = cardsByStage[targetStage] ?? []
      const overIndex = targetCards.findIndex((c) => c.id === over.id)
      const newPosition = overIndex >= 0 ? overIndex : targetCards.length

      if (card.stage === targetStage && card.position === newPosition) return

      moveCard.mutate({
        cardId,
        toStage: targetStage,
        toPosition: newPosition,
        pipeline,
      })
    },
    [cards, cardsByStage, isAdmin, moveCard, pipeline],
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="text-foreground-subtle animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-danger py-10 text-center text-sm">
        Erro ao carregar pipeline: {error.message}
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-xl font-semibold tracking-tight">
            Pipeline — {config.label}
          </h1>
          <p className="text-foreground-muted mt-1 text-sm">
            {cards?.length ?? 0} cards ativos
          </p>
        </div>
        {isAdmin && <CreateCardDialog pipeline={pipeline} />}
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex h-full gap-4">
            {columns.map((stage) => (
              <KanbanColumn
                key={stage.key}
                stage={stage}
                cards={cardsByStage[stage.key] ?? []}
                pipeline={pipeline}
                isAdmin={isAdmin}
                onCardClick={setSelectedCard}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard && (
              <KanbanCard
                card={activeCard}
                stageConfig={columns.find((c) => c.key === activeCard.stage)!}
                pipeline={pipeline}
                isAdmin={isAdmin}
                onClick={() => {}}
                isDragOverlay
              />
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Detail sheet */}
      {selectedCard && (
        <CardDetailSheet
          card={selectedCard}
          pipeline={pipeline}
          isAdmin={isAdmin}
          onClose={() => setSelectedCard(null)}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Verify types compile**

Run: `pnpm typecheck`
Expected: Will fail because `KanbanCard`, `CardDetailSheet`, and `CreateCardDialog` don't exist yet. This is expected — they're created in Tasks 7-8.

- [ ] **Step 4: Commit**

```bash
git add src/features/pipelines/shared/components/kanban-board.tsx src/features/pipelines/shared/components/kanban-column.tsx
git commit -m "feat: add KanbanBoard and KanbanColumn components

Board shell with DndContext, horizontal scroll, drag overlay.
Column with droppable zone and sortable card list."
```

---

## Task 7: KanbanCard Component

**Files:**
- Create: `src/features/pipelines/shared/components/kanban-card.tsx`

- [ ] **Step 1: Create KanbanCard component**

Create `src/features/pipelines/shared/components/kanban-card.tsx`:

```typescript
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Lock, MessageSquare } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { PipelineType } from '@/shared/types'
import type { StageConfig, KanbanCardWithRelations } from '../types'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../lib/sla'

interface KanbanCardProps {
  card: KanbanCardWithRelations
  stageConfig: StageConfig
  pipeline: string
  isAdmin: boolean
  onClick: () => void
  isDragOverlay?: boolean
}

const SLA_COLORS = {
  ok: { bar: 'bg-success', text: 'text-success', bg: 'bg-success-muted' },
  at_risk: { bar: 'bg-warning', text: 'text-warning', bg: 'bg-warning-muted' },
  overdue: { bar: 'bg-danger', text: 'text-danger', bg: 'bg-danger-muted' },
} as const

export function KanbanCard({
  card,
  stageConfig,
  pipeline,
  isAdmin,
  onClick,
  isDragOverlay,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: card.is_blocked && !isAdmin,
    data: { stage: card.stage },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const now = new Date()
  const progress = calcSlaProgress(card.stage_entered_at, stageConfig.slaHours, now)
  const slaStatus = stageConfig.slaHours > 0 ? calcSlaStatus(progress) : 'ok'
  const timeRemaining = formatTimeRemaining(card.stage_entered_at, stageConfig.slaHours, now)
  const colors = SLA_COLORS[slaStatus]
  const hasPendingApproval = Boolean(stageConfig.approval)

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={isDragOverlay ? undefined : style}
      {...(isDragOverlay ? {} : attributes)}
      {...(isDragOverlay ? {} : listeners)}
      onClick={onClick}
      className={cn(
        'cursor-pointer rounded-xl bg-surface-raised p-3.5 transition',
        'hover:ring-1 hover:ring-border',
        isDragging && 'opacity-40',
        isDragOverlay && 'rotate-2 shadow-lg',
        card.is_blocked && 'opacity-60 ring-1 ring-danger/25',
        slaStatus === 'overdue' && !card.is_blocked && 'ring-1 ring-danger/20',
      )}
    >
      {/* Header: client name + badges */}
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-foreground-subtle text-[10px] font-medium uppercase tracking-wider">
          {card.project.client.name}
        </span>
        <div className="flex items-center gap-1.5">
          {card.is_blocked && (
            <span className="text-danger flex items-center gap-1 text-[10px] font-medium">
              <Lock size={10} /> Bloqueado
            </span>
          )}
          {hasPendingApproval && !card.is_blocked && (
            <span className="bg-info-muted text-info rounded px-1.5 py-0.5 text-[9px] font-medium">
              Aguardando {stageConfig.approval!.role === 'admin' ? 'Gestor' : 'Cliente'}
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <p className="text-foreground text-sm font-semibold leading-tight">
        {card.project.title}
      </p>

      {/* SLA bar */}
      {stageConfig.slaHours > 0 && (
        <div className="mt-2.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-foreground-subtle text-[10px]">SLA</span>
            <span className={cn('text-[10px] font-medium', colors.text)}>
              {timeRemaining}
            </span>
          </div>
          <div className="bg-surface h-[3px] overflow-hidden rounded-full">
            <div
              className={cn('h-full rounded-full transition-all', colors.bar)}
              style={{ width: `${Math.min(progress * 100, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer: assignee + cycle */}
      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {card.assignee ? (
            <>
              <div className="bg-accent-muted text-accent flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold">
                {card.assignee.full_name.charAt(0).toUpperCase()}
              </div>
              <span className="text-foreground-subtle text-[11px]">
                {card.assignee.full_name.split(' ')[0]}
              </span>
            </>
          ) : (
            <span className="text-foreground-subtle text-[11px] italic">
              Sem atribuir
            </span>
          )}
        </div>
        <span className="text-foreground-subtle text-[10px]">
          Ciclo {card.project.cycle_number}
        </span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify types compile**

Run: `pnpm typecheck`
Expected: May still fail due to missing `CardDetailSheet` and `CreateCardDialog`. Expected — those are next.

- [ ] **Step 3: Commit**

```bash
git add src/features/pipelines/shared/components/kanban-card.tsx
git commit -m "feat: add KanbanCard component with SLA bar and approval badges

Detailed card variant with progress bar, client name, assignee avatar,
blocked state, drag-and-drop via dnd-kit sortable."
```

---

## Task 8: CardDetailSheet (Side Panel)

**Files:**
- Create: `src/features/pipelines/shared/components/card-detail-sheet.tsx`

- [ ] **Step 1: Create the card detail sheet**

Create `src/features/pipelines/shared/components/card-detail-sheet.tsx`:

```typescript
import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import * as Tabs from '@radix-ui/react-tabs'
import {
  X,
  Lock,
  Unlock,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/shared/lib/cn'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType, Approval } from '@/shared/types'
import type { KanbanCardWithRelations } from '../types'
import { getStageConfig, PIPELINE_CONFIGS } from '../config'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../lib/sla'
import { useMoveCard } from '../hooks/use-move-card'
import { useApproveCard, useRejectCard } from '../hooks/use-card-approval'
import { useAutoTransition } from '../hooks/use-auto-transition'
import { useState } from 'react'

interface CardDetailSheetProps {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  isAdmin: boolean
  onClose: () => void
}

export function CardDetailSheet({
  card,
  pipeline,
  isAdmin,
  onClose,
}: CardDetailSheetProps) {
  const stageConfig = getStageConfig(pipeline, card.stage)
  const config = PIPELINE_CONFIGS[pipeline]

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Find next stage for "move to" button
  const currentIndex = config.stages.findIndex((s) => s.key === card.stage)
  const nextStage = currentIndex >= 0 ? config.stages[currentIndex + 1] : null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/50"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="bg-surface border-border fixed top-0 right-0 z-50 flex h-full w-full max-w-lg flex-col border-l shadow-lg">
        {/* Header */}
        <div className="border-border flex items-start justify-between border-b p-5">
          <div className="min-w-0 flex-1">
            <p className="text-foreground-subtle text-xs font-medium uppercase tracking-wider">
              {card.project.client.name}
            </p>
            <h2 className="text-foreground mt-1 text-lg font-semibold leading-tight">
              {card.project.title}
            </h2>
            <div className="mt-2 flex items-center gap-2">
              <StageBadge stage={stageConfig?.label ?? card.stage} />
              {stageConfig && stageConfig.slaHours > 0 && (
                <SlaBadge stageEnteredAt={card.stage_entered_at} slaHours={stageConfig.slaHours} />
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Admin actions bar */}
        {isAdmin && (
          <div className="border-border flex items-center gap-2 border-b px-5 py-3">
            <BlockToggle cardId={card.id} isBlocked={card.is_blocked} pipeline={pipeline} />
            <AssigneeSelector cardId={card.id} currentAssignee={card.assignee} pipeline={pipeline} />
          </div>
        )}

        {/* Tabs body */}
        <Tabs.Root defaultValue="detalhes" className="flex flex-1 flex-col overflow-hidden">
          <Tabs.List className="border-border flex shrink-0 border-b px-5">
            {['detalhes', 'aprovacoes', 'atividade'].map((tab) => (
              <Tabs.Trigger
                key={tab}
                value={tab}
                className="text-foreground-muted data-[state=active]:text-accent data-[state=active]:border-accent -mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-medium capitalize transition"
              >
                {tab === 'aprovacoes' ? 'Aprovações' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <div className="flex-1 overflow-y-auto p-5">
            <Tabs.Content value="detalhes">
              <DetailsTab card={card} pipeline={pipeline} stageConfig={stageConfig} />
            </Tabs.Content>
            <Tabs.Content value="aprovacoes">
              <ApprovalsTab card={card} pipeline={pipeline} isAdmin={isAdmin} stageConfig={stageConfig} />
            </Tabs.Content>
            <Tabs.Content value="atividade">
              <ActivityTab card={card} />
            </Tabs.Content>
          </div>
        </Tabs.Root>

        {/* Footer: move to next stage */}
        {nextStage && !card.is_blocked && (
          <MoveToNextFooter
            cardId={card.id}
            card={card}
            nextStage={nextStage}
            pipeline={pipeline}
          />
        )}
      </div>
    </>
  )
}

// ── Sub-components ──

function StageBadge({ stage }: { stage: string }) {
  return (
    <span className="bg-surface-raised text-foreground-muted rounded-md px-2 py-0.5 text-xs font-medium">
      {stage}
    </span>
  )
}

function SlaBadge({ stageEnteredAt, slaHours }: { stageEnteredAt: string; slaHours: number }) {
  const now = new Date()
  const progress = calcSlaProgress(stageEnteredAt, slaHours, now)
  const status = calcSlaStatus(progress)
  const text = formatTimeRemaining(stageEnteredAt, slaHours, now)

  const colorMap = {
    ok: 'bg-success-muted text-success',
    at_risk: 'bg-warning-muted text-warning',
    overdue: 'bg-danger-muted text-danger',
  }

  return (
    <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', colorMap[status])}>
      {text}
    </span>
  )
}

function BlockToggle({
  cardId,
  isBlocked,
  pipeline,
}: {
  cardId: string
  isBlocked: boolean
  pipeline: PipelineType
}) {
  const moveCard = useMoveCard()

  async function handleToggle() {
    const { error } = await supabase
      .from('kanban_cards')
      .update({ is_blocked: !isBlocked })
      .eq('id', cardId)

    if (error) {
      toast.error('Erro ao alterar bloqueio')
      return
    }
    toast.success(isBlocked ? 'Card desbloqueado' : 'Card bloqueado')
  }

  return (
    <button
      onClick={handleToggle}
      className={cn(
        'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
        isBlocked
          ? 'bg-danger-muted text-danger hover:bg-danger/20'
          : 'bg-surface-raised text-foreground-muted hover:text-foreground',
      )}
    >
      {isBlocked ? <Unlock size={12} /> : <Lock size={12} />}
      {isBlocked ? 'Desbloquear' : 'Bloquear'}
    </button>
  )
}

function AssigneeSelector({
  cardId,
  currentAssignee,
  pipeline,
}: {
  cardId: string
  currentAssignee: KanbanCardWithRelations['assignee']
  pipeline: PipelineType
}) {
  const { data: users } = useQuery({
    queryKey: ['users', 'staff'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, avatar_url, role')
        .in('role', ['redator', 'filmmaker', 'editor', 'admin'])
        .eq('is_active', true)
        .order('full_name')

      if (error) throw error
      return data
    },
  })

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value || null
    const { error } = await supabase
      .from('kanban_cards')
      .update({ assignee_id: value })
      .eq('id', cardId)

    if (error) {
      toast.error('Erro ao atribuir')
      return
    }
    toast.success('Atribuição atualizada')
  }

  return (
    <select
      value={currentAssignee?.id ?? ''}
      onChange={handleChange}
      className="bg-surface-raised border-border text-foreground rounded-lg border px-2 py-1.5 text-xs"
    >
      <option value="">Sem atribuir</option>
      {users?.map((u) => (
        <option key={u.id} value={u.id}>
          {u.full_name}
        </option>
      ))}
    </select>
  )
}

function DetailsTab({
  card,
  pipeline,
  stageConfig,
}: {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  stageConfig: ReturnType<typeof getStageConfig>
}) {
  const now = new Date()
  const progress = stageConfig?.slaHours
    ? calcSlaProgress(card.stage_entered_at, stageConfig.slaHours, now)
    : 0
  const slaStatus = stageConfig?.slaHours ? calcSlaStatus(progress) : 'ok'

  const colorMap = {
    ok: 'bg-success',
    at_risk: 'bg-warning',
    overdue: 'bg-danger',
  }

  return (
    <div className="space-y-4">
      <DetailRow label="Pipeline" value={PIPELINE_CONFIGS[pipeline].label} />
      <DetailRow label="Ciclo" value={`#${card.project.cycle_number}`} />
      <DetailRow
        label="Criado em"
        value={format(new Date(card.created_at), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
      />
      {card.started_at && (
        <DetailRow
          label="Iniciado em"
          value={format(new Date(card.started_at), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
        />
      )}
      <DetailRow
        label="Entrou no stage"
        value={format(new Date(card.stage_entered_at), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
      />

      {stageConfig && stageConfig.slaHours > 0 && (
        <div>
          <p className="text-foreground-subtle mb-1.5 text-xs font-medium uppercase tracking-wider">
            SLA Progress
          </p>
          <div className="bg-surface h-2 overflow-hidden rounded-full">
            <div
              className={cn('h-full rounded-full transition-all', colorMap[slaStatus])}
              style={{ width: `${Math.min(progress * 100, 100)}%` }}
            />
          </div>
          <p className="text-foreground-subtle mt-1 text-xs">
            {Math.round(progress * 100)}% — {formatTimeRemaining(card.stage_entered_at, stageConfig.slaHours, now)}
          </p>
        </div>
      )}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-foreground-subtle text-xs font-medium uppercase tracking-wider">
        {label}
      </p>
      <p className="text-foreground mt-0.5 text-sm">{value}</p>
    </div>
  )
}

function ApprovalsTab({
  card,
  pipeline,
  isAdmin,
  stageConfig,
}: {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  isAdmin: boolean
  stageConfig: ReturnType<typeof getStageConfig>
}) {
  const [feedback, setFeedback] = useState('')
  const approveCard = useApproveCard()
  const rejectCard = useRejectCard()
  const autoTransition = useAutoTransition()

  const { data: approvals } = useQuery({
    queryKey: ['approvals', card.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('*')
        .eq('card_id', card.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as Approval[]
    },
  })

  const hasPendingApproval = Boolean(stageConfig?.approval)
  const canApprove = isAdmin && stageConfig?.approval?.role === 'admin'

  function handleApprove() {
    approveCard.mutate(
      {
        cardId: card.id,
        cardStage: card.stage,
        pipeline,
        feedback: feedback || undefined,
      },
      {
        onSuccess: ({ nextStage }) => {
          toast.success('Aprovado')
          setFeedback('')

          // Check if next stage has auto-transition
          if (nextStage.autoTransition) {
            autoTransition.mutate({
              cardId: card.id,
              cardStage: nextStage.key,
              projectId: card.project_id,
              pipeline,
            })
          }
        },
        onError: () => toast.error('Erro ao aprovar'),
      },
    )
  }

  function handleReject() {
    if (!feedback.trim()) {
      toast.error('Feedback obrigatório para rejeitar')
      return
    }
    rejectCard.mutate(
      { cardId: card.id, cardStage: card.stage, pipeline, feedback },
      {
        onSuccess: () => {
          toast.success('Rejeitado — card movido para ajustes')
          setFeedback('')
        },
        onError: () => toast.error('Erro ao rejeitar'),
      },
    )
  }

  return (
    <div className="space-y-4">
      {/* Approval action */}
      {hasPendingApproval && canApprove && (
        <div className="bg-surface-raised rounded-xl p-4">
          <p className="text-foreground mb-3 text-sm font-medium">
            Aprovação pendente ({stageConfig!.approval!.role === 'admin' ? 'Gestor' : 'Cliente'})
          </p>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Feedback (opcional para aprovar, obrigatório para rejeitar)"
            className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent mb-3 w-full rounded-lg border px-3 py-2 text-sm outline-none transition"
            rows={3}
          />
          <div className="flex gap-2">
            <button
              onClick={handleApprove}
              disabled={approveCard.isPending}
              className="bg-success hover:bg-success/90 flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-black transition disabled:opacity-50"
            >
              {approveCard.isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Aprovar
            </button>
            <button
              onClick={handleReject}
              disabled={rejectCard.isPending}
              className="bg-surface border-danger/30 text-danger hover:bg-danger-muted flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition disabled:opacity-50"
            >
              {rejectCard.isPending ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
              Rejeitar
            </button>
          </div>
        </div>
      )}

      {/* Approval history */}
      <div>
        <p className="text-foreground-subtle mb-2 text-xs font-medium uppercase tracking-wider">
          Histórico
        </p>
        {approvals?.length === 0 && (
          <p className="text-foreground-subtle text-sm">Nenhuma aprovação registrada.</p>
        )}
        {approvals?.map((a) => (
          <div key={a.id} className="border-border mb-2 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'text-xs font-medium',
                  a.status === 'approved' ? 'text-success' : 'text-danger',
                )}
              >
                {a.status === 'approved' ? 'Aprovado' : 'Rejeitado'} ({a.approver_role})
              </span>
              <span className="text-foreground-subtle text-[10px]">
                {format(new Date(a.created_at), 'dd/MM HH:mm')}
              </span>
            </div>
            {a.feedback && (
              <p className="text-foreground-muted mt-1 text-xs">{a.feedback}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function ActivityTab({ card }: { card: KanbanCardWithRelations }) {
  const { data: logs } = useQuery({
    queryKey: ['audit_log', 'kanban_card', card.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .eq('entity_type', 'kanban_card')
        .eq('entity_id', card.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      return data
    },
  })

  if (!logs?.length) {
    return <p className="text-foreground-subtle text-sm">Nenhuma atividade registrada.</p>
  }

  return (
    <div className="space-y-2">
      {logs.map((log) => (
        <div key={log.id} className="border-border rounded-lg border p-3">
          <p className="text-foreground text-xs">{log.action}</p>
          <p className="text-foreground-subtle mt-0.5 text-[10px]">
            {format(new Date(log.created_at), "dd/MM HH:mm")}
          </p>
        </div>
      ))}
    </div>
  )
}

function MoveToNextFooter({
  cardId,
  card,
  nextStage,
  pipeline,
}: {
  cardId: string
  card: KanbanCardWithRelations
  nextStage: { key: string; label: string; autoTransition?: { toPipeline: PipelineType; toStage: string } }
  pipeline: PipelineType
}) {
  const moveCard = useMoveCard()
  const autoTransition = useAutoTransition()

  function handleMove() {
    moveCard.mutate(
      { cardId, toStage: nextStage.key, toPosition: 0, pipeline },
      {
        onSuccess: () => {
          toast.success(`Movido para ${nextStage.label}`)

          // If next stage has auto-transition, trigger it
          if (nextStage.autoTransition) {
            autoTransition.mutate({
              cardId,
              cardStage: nextStage.key,
              projectId: card.project_id,
              pipeline,
            })
          }
        },
      },
    )
  }

  return (
    <div className="border-border border-t p-4">
      <button
        onClick={handleMove}
        disabled={moveCard.isPending}
        className="bg-accent hover:bg-accent-hover flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
      >
        {moveCard.isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <ChevronRight size={14} />
        )}
        Mover para {nextStage.label}
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Verify types compile**

Run: `pnpm typecheck`
Expected: May still fail for `CreateCardDialog` — that's next.

- [ ] **Step 3: Commit**

```bash
git add src/features/pipelines/shared/components/card-detail-sheet.tsx
git commit -m "feat: add CardDetailSheet side panel

Tabs for detalhes, aprovações (with approve/reject actions), and
atividade. Admin actions: block/unblock, assignee selector. Footer
with move-to-next-stage button."
```

---

## Task 9: CreateCardDialog + Pipeline Pages + Router Wiring

**Files:**
- Create: `src/features/pipelines/shared/components/create-card-dialog.tsx`
- Create: `src/features/pipelines/redator/redator-page.tsx`
- Create: `src/features/pipelines/filmmaker/filmmaker-page.tsx`
- Create: `src/features/pipelines/editor/editor-page.tsx`
- Modify: `src/app/router.tsx`
- Modify: `src/layouts/app-layout.tsx:65`

- [ ] **Step 1: Create CreateCardDialog**

Create `src/features/pipelines/shared/components/create-card-dialog.tsx`:

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'

interface CreateCardDialogProps {
  pipeline: PipelineType
}

export function CreateCardDialog({ pipeline }: CreateCardDialogProps) {
  const [open, setOpen] = useState(false)
  const [projectId, setProjectId] = useState('')
  const queryClient = useQueryClient()

  const { data: projects } = useQuery({
    queryKey: ['projects', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('id, title, client_id, clients(name)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (error) throw error
      return data
    },
    enabled: open,
  })

  const createCard = useMutation({
    mutationFn: async (selectedProjectId: string) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .insert({
          project_id: selectedProjectId,
          pipeline_type: pipeline,
          stage: 'backlog',
          position: 0,
          sla_status: 'ok',
          started_at: new Date().toISOString(),
          stage_entered_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards', pipeline] })
      toast.success('Card criado no backlog')
      setProjectId('')
      setOpen(false)
    },
    onError: () => toast.error('Erro ao criar card'),
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!projectId) return
    createCard.mutate(projectId)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-black transition">
          <Plus size={16} />
          Novo Card
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Novo Card
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="project-select"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Projeto
              </label>
              <select
                id="project-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="bg-background border-border text-foreground focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
              >
                <option value="">Selecione um projeto</option>
                {projects?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {(p as any).clients?.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={!projectId || createCard.isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
              >
                {createCard.isPending && <Loader2 size={14} className="animate-spin" />}
                Criar Card
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
```

- [ ] **Step 2: Create pipeline page components**

Create `src/features/pipelines/redator/redator-page.tsx`:

```typescript
import { KanbanBoard } from '../shared/components/kanban-board'

export function RedatorPage() {
  return <KanbanBoard pipeline="redator" />
}
```

Create `src/features/pipelines/filmmaker/filmmaker-page.tsx`:

```typescript
import { KanbanBoard } from '../shared/components/kanban-board'

export function FilmmakerPage() {
  return <KanbanBoard pipeline="filmmaker" />
}
```

Create `src/features/pipelines/editor/editor-page.tsx`:

```typescript
import { KanbanBoard } from '../shared/components/kanban-board'

export function EditorPage() {
  return <KanbanBoard pipeline="editor" />
}
```

- [ ] **Step 3: Update router to use pipeline pages**

In `src/app/router.tsx`, add imports at the top:

```typescript
import { RedatorPage } from '@/features/pipelines/redator/redator-page'
import { FilmmakerPage } from '@/features/pipelines/filmmaker/filmmaker-page'
import { EditorPage } from '@/features/pipelines/editor/editor-page'
```

Replace the three pipeline route `component` values:

```typescript
const pipelineRedatorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/redator',
  component: () => (
    <RequireAuth roles={['admin', 'redator']}>
      <RedatorPage />
    </RequireAuth>
  ),
})

const pipelineFilmmakerRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/filmmaker',
  component: () => (
    <RequireAuth roles={['admin', 'filmmaker']}>
      <FilmmakerPage />
    </RequireAuth>
  ),
})

const pipelineEditorRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/pipeline/editor',
  component: () => (
    <RequireAuth roles={['admin', 'editor']}>
      <EditorPage />
    </RequireAuth>
  ),
})
```

- [ ] **Step 4: Update app layout for full-height pipeline pages**

In `src/layouts/app-layout.tsx`, change the page content wrapper (line 65) to allow pipelines to use full height:

Replace:
```tsx
<div className="flex-1 overflow-y-auto p-6">
  <Outlet />
</div>
```

With:
```tsx
<div className="flex flex-1 flex-col overflow-hidden p-6">
  <Outlet />
</div>
```

- [ ] **Step 5: Verify full build**

Run: `pnpm typecheck && pnpm lint`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add src/features/pipelines/ src/app/router.tsx src/layouts/app-layout.tsx
git commit -m "feat: wire up pipeline pages and CreateCardDialog

Three pipeline routes now render real KanbanBoard components.
Admin can create cards manually via dialog. Layout updated for
full-height board display."
```

---

## Task 10: Verification & Polish

**Files:** No new files — verification and minor fixes only.

- [ ] **Step 1: Run full test suite**

Run: `pnpm test`
Expected: All SLA tests pass

- [ ] **Step 2: Run type check**

Run: `pnpm typecheck`
Expected: No errors

- [ ] **Step 3: Run linter**

Run: `pnpm lint`
Expected: No warnings (zero tolerance configured)

- [ ] **Step 4: Run build**

Run: `pnpm build`
Expected: Successful production build

- [ ] **Step 5: Fix any errors found in steps 1-4**

Address any type errors, lint warnings, or build failures.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: fix lint/type/build issues from pipeline implementation"
```

(Skip this commit if steps 1-4 all passed cleanly.)
