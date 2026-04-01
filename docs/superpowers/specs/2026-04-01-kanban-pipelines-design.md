# Kanban Pipelines — Design Spec

Content Production ERP — core pipeline system for managing video production through three sequential stages: Redator, Filmmaker, Editor.

## Overview

Three Kanban boards sharing the same component architecture (Approach A — monolithic board with config map). Each pipeline has its own stages, SLA rules, and approval flow. Cards transition automatically between pipelines when all approvals pass.

## Pipeline Stages

### Redator (6 stages + ajustes)

```
backlog → a_fazer → fazendo → feito → aprovacao_gestor → aprovacao_cliente → [auto-transition to filmmaker]
                                  ↑                              |
                                  └──── ajustes ←────────────────┘ (rejection from either approver)
```

- `feito`: card awaits admin/gestor approval
- `aprovacao_gestor`: card awaits client approval
- Rejection from gestor → `ajustes` → back to `feito` (re-approval from gestor)
- Rejection from client → `ajustes` → back to `feito` (full re-approval cycle: gestor then client)
- Client approval → automatic transition: new card created in filmmaker `backlog`

### Filmmaker (8 stages + ajustes)

```
backlog → marcando_captacao → captacao_marcada → captacao_remarcada → decupagem → subindo_drive → pronto_para_edicao → aprovacao_gestor → [auto-transition to editor]
                                                                                        ↑                                    |
                                                                                        └──── ajustes ←──────────────────────┘ (rejection)
```

- `pronto_para_edicao`: card awaits admin/gestor approval
- Rejection → `ajustes` → back to `pronto_para_edicao`
- Approval → automatic transition: new card created in editor `backlog`

### Editor (7 stages + ajustes)

```
backlog → a_fazer → fazendo → pronto → aprovacao_gestor → aprovacao_cliente → aprovado → [project completed]
                                  ↑                              |
                                  └──── ajustes ←────────────────┘ (rejection from either approver)
```

- `pronto`: card awaits admin/gestor approval
- `aprovacao_gestor`: card awaits client approval
- Rejection from gestor → `ajustes` → back to `pronto`
- Rejection from client → `ajustes` → back to `pronto` (full re-approval cycle)
- Client approval → card moves to `aprovado`, project status set to `completed`

## SLA System

- Each stage has a configurable SLA in hours
- SLA timer starts when a card enters a stage
- At 80% of elapsed time → status changes to `at_risk` (yellow)
- At 100% → status changes to `overdue` (red)
- SLA is calculated client-side in real time from `stage_entered_at` + `slaHours` config
- `sla_status` field in DB is updated periodically via Edge Function (for notifications and dashboard queries)

## Approval Flow

Approvals use the existing `approvals` table. Each approval stage creates a new `approvals` row.

| Pipeline | Approval 1 | Approval 2 |
|----------|-----------|-----------|
| Redator | `admin` at `feito` | `cliente` at `aprovacao_gestor` |
| Filmmaker | `admin` at `pronto_para_edicao` | — |
| Editor | `admin` at `pronto` | `cliente` at `aprovacao_gestor` |

Rejection includes a `feedback` text field. On rejection:
1. Card moves to `ajustes`
2. After adjustments, card moves back to the delivery stage (e.g., `feito`, `pronto`)
3. Re-approval starts from the admin (gestor), even if the client was the one who rejected

## Auto-Transition Between Pipelines

When the final approval of a pipeline is granted:
1. Current card's `completed_at` is set to `now()`
2. A new `kanban_card` is created in the next pipeline's `backlog` with `position: 0`
3. The `project` row is updated: `current_assignee_role` changes to the next pipeline's role, `current_stage` resets to `backlog`

Transition map:
- Redator `aprovacao_cliente` (approved) → Filmmaker `backlog`
- Filmmaker `aprovacao_gestor` (approved) → Editor `backlog`
- Editor `aprovacao_cliente` (approved) → Project `status = completed`

## Permissions

| Action | Admin | Team member (own pipeline) |
|--------|-------|---------------------------|
| View board | All 3 pipelines | Own pipeline only |
| Drag cards between stages | Yes | Yes (free movement) |
| Reorder cards within column | Yes | Yes |
| Assign cards | Yes | No |
| Block/unblock cards | Yes (hard lock) | No |
| Create cards manually | Yes | No |
| Approve/reject | Yes (gestor role) | No |

Blocked cards: hard lock — nobody can move them until admin unblocks. Visual: reduced opacity + lock icon + "Bloqueado" badge.

## Realtime

Supabase Realtime subscription on `kanban_cards` table, filtered by `pipeline_type`. Events (INSERT, UPDATE, DELETE) invalidate the TanStack Query cache, triggering a re-fetch. This ensures all users viewing the same board see updates instantly.

## Board Layout

Horizontal scroll with fixed-width columns (~260px). All stages visible side by side. Board occupies full available height below the page header. Scrollbar styled to match the design system.

## Card Design (Detailed variant)

Each card displays:
- **Header**: client name (uppercase, muted) + cycle badge or approval pending badge
- **Title**: project title, semibold
- **SLA bar**: thin progress bar colored by status (green/yellow/red) + text showing time remaining or "Atrasado Xd"
- **Footer**: assignee avatar + name on the left. Right side: approve/reject buttons (if admin + approval pending), or comment count badge
- **Blocked state**: red inner border, lock icon + "Bloqueado" badge in header, reduced opacity
- **Overdue state**: subtle red border glow

## Card Detail Sheet (Side Panel)

Slides in from the right. Board visible behind with overlay dimming.

### Header
- Project title + client name
- Stage badge + SLA badge
- Assignee selector (admin only)
- Block/unblock toggle (admin only)

### Body (scrollable sections)
- **Detalhes**: cycle, pipeline, dates (created, started, SLA deadline), SLA progress bar
- **Aprovacoes**: approval history with feedback. If pending: approve/reject buttons + feedback textarea
- **Atividade**: movement log (who moved, when, from/to stage)
- **Justificativas**: delay justifications list + add form (if overdue)

### Footer
- "Mover para [next stage]" button (shortcut for drag-and-drop)

## Component Architecture

```
src/features/pipelines/
├── shared/
│   ├── config.ts                  # PIPELINE_STAGES config map
│   ├── types.ts                   # PipelineConfig, StageConfig
│   ├── components/
│   │   ├── kanban-board.tsx        # Generic board: receives pipeline type
│   │   ├── kanban-column.tsx       # Column: header + droppable zone
│   │   ├── kanban-card.tsx         # Detailed card with SLA bar, badges, actions
│   │   ├── card-detail-sheet.tsx   # Side panel with sections
│   │   └── create-card-dialog.tsx  # Admin: manual card creation
│   ├── hooks/
│   │   ├── use-kanban-cards.ts     # Query + realtime subscription per pipeline
│   │   ├── use-move-card.ts        # Move card mutation (drag or button)
│   │   ├── use-card-approval.ts    # Approve/reject with feedback
│   │   └── use-auto-transition.ts  # Detect final approval → create in next pipeline
│   └── lib/
│       └── sla.ts                  # SLA calculation: time remaining, status, % elapsed
├── redator/
│   └── redator-page.tsx            # <KanbanBoard pipeline="redator" />
├── filmmaker/
│   └── filmmaker-page.tsx          # <KanbanBoard pipeline="filmmaker" />
└── editor/
    └── editor-page.tsx             # <KanbanBoard pipeline="editor" />
```

## Data Flow

1. **Query**: `useKanbanCards(pipeline)` fetches cards from Supabase filtered by `pipeline_type`, grouped by stage client-side
2. **Realtime**: Subscribe to `kanban_cards` with filter `pipeline_type=eq.{pipeline}`. Events invalidate TanStack Query cache
3. **Drag-and-drop**: dnd-kit `DndContext` → `onDragEnd` → `useMoveCard` mutation → updates `stage` + `position` + recalculates SLA if stage changed
4. **Approval**: `useCardApproval` → inserts into `approvals` table + moves card to next stage (or `ajustes` if rejected)
5. **Auto-transition**: `useAutoTransition` — when final approval passes, creates new card in next pipeline's `backlog` + sets `completed_at` on current card
6. **SLA**: Calculated client-side from stage entry timestamp + `slaHours` config. `sla_status` in DB updated via periodic Edge Function

## Schema Changes Required

New migration to update stage types and add `stage_entered_at` column:

1. Update `RedatorStage`: add `aprovacao_cliente`, rename `aprovado_gestor` → `aprovacao_gestor`
2. Update `FilmmakerStage`: add `ajustes` and `aprovacao_gestor`
3. Update `EditorStage`: add `aprovacao_gestor`, `aprovacao_cliente`
4. Add `stage_entered_at timestamptz` to `kanban_cards` (for per-stage SLA tracking — reset to `now()` on every stage change)
5. Update TypeScript types in `database.ts` to match

## Config Map Structure

```typescript
interface StageConfig {
  key: string
  label: string
  slaHours: number
  approval?: {
    role: 'admin' | 'cliente'
    onReject: string          // stage to move to on rejection
    onApprove?: string        // explicit next stage (defaults to next in sequence)
  }
  autoTransition?: {
    toPipeline: PipelineType
    toStage: string
  }
  isTerminal?: boolean        // true for editor's 'aprovado' — marks project complete
}

interface PipelineConfig {
  type: PipelineType
  label: string
  stages: StageConfig[]
  ajustesStage: StageConfig   // the ajustes stage config (shared return point)
}
```
