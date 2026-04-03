# Agenda Filmmaker Design

**Spec**: `.specs/features/agenda-filmmaker/spec.md`
**Context**: `.specs/features/agenda-filmmaker/context.md`
**Status**: Draft

---

## Architecture Overview

```
AgendaPage
├── useCaptacoes(filmmakerFilter?)     → TanStack Query
├── FullCalendar                        → dayGrid, timeGrid, interaction plugins
│   ├── eventClick → CaptacaoPopover
│   └── eventContent → custom render (client name, location, status color)
├── CaptacaoPopover                     → detail + reschedule action
│   └── RescheduleDialog               → new date + justification form
├── FilmmakerFilter (admin only)        → Radix Select
└── Supabase queries
    ├── captacoes (with card→project→client joins)
    └── users (filmmakers for filter)
```

**FullCalendar integration:**
- Plugins: `dayGridPlugin`, `timeGridPlugin`, `interactionPlugin`
- Views: `dayGridMonth` (default), `timeGridWeek`, `timeGridDay`
- `headerToolbar`: `{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }`
- Events mapped from captacoes → FullCalendar `EventInput` format
- `eventClick` opens CaptacaoPopover
- `eventContent` renders custom JSX (client name, location icon, status dot)
- Dark theme via CSS overrides in a dedicated `agenda-calendar.css`

**Scheduling flow (from pipeline):**
The scheduling form lives in the CardDetailSheet (already exists). When a card is in `marcando_captacao`, a "Agendar Captacao" section appears with date/time picker and location input. On submit: create captacao + move card to `captacao_marcada`. This means T2 modifies the existing CardDetailSheet, not the agenda page.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| CardDetailSheet | `src/features/pipelines/shared/components/card-detail-sheet.tsx` | Extend with scheduling section for `marcando_captacao` stage |
| useMoveCard | `src/features/pipelines/shared/hooks/use-move-card.ts` | Move card after scheduling/rescheduling |
| PIPELINE_CONFIGS | `src/features/pipelines/shared/config.ts` | Check stage for conditional rendering |
| getStageConfig | `src/features/pipelines/shared/config.ts` | Get stage info |
| PIPELINE_LABELS | `src/shared/lib/constants.ts` | Labels for display |
| MAX_RESCHEDULES, RESCHEDULE_MIN_HOURS | `src/shared/lib/constants.ts` | Validation constants |
| cn() | `src/shared/lib/cn.ts` | Conditional classes |
| supabase | `src/shared/lib/supabase.ts` | Database queries |
| Radix Select | `@radix-ui/react-select` | Filmmaker filter dropdown |
| Radix Popover | `@radix-ui/react-popover` | Captacao detail popover |
| Radix Dialog | `@radix-ui/react-dialog` | Reschedule dialog |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Supabase Postgres | Query captacoes with card→project→client joins |
| FullCalendar | Map captacao rows to EventInput objects |
| Pipeline system | Scheduling creates captacao + moves card |
| Auth | useCurrentUser for filmmaker ID, useHasRole for admin detection |

---

## Components

### AgendaPage

- **Purpose**: Page shell with FullCalendar, filmmaker filter (admin), and captacao popover state
- **Location**: `src/features/agenda/agenda-page.tsx`
- **Dependencies**: useCaptacoes, useCurrentUser, useHasRole, FullCalendar, CaptacaoPopover, FilmmakerFilter
- **Reuses**: Auth hooks, design tokens

### useCaptacoes (hook)

- **Purpose**: Fetch captacoes with card→project→client joins, optionally filtered by filmmaker
- **Location**: `src/features/agenda/hooks/use-captacoes.ts`
- **Interfaces**: `useCaptacoes(filmmakerFilter?: string | null) → { data: CaptacaoWithRelations[]; isLoading; error }`
- **Dependencies**: supabase, TanStack Query
- **Reuses**: Query pattern from useKanbanCards

### useCreateCaptacao (hook)

- **Purpose**: Create captacao + move card to `captacao_marcada`
- **Location**: `src/features/agenda/hooks/use-create-captacao.ts`
- **Interfaces**: `useCreateCaptacao() → UseMutationResult`
- **Dependencies**: supabase, useMoveCard pattern
- **Reuses**: Mutation pattern from pipeline hooks

### useRescheduleCaptacao (hook)

- **Purpose**: Update captacao date, increment reschedule_count, set status to rescheduled, move card to `captacao_remarcada`
- **Location**: `src/features/agenda/hooks/use-reschedule-captacao.ts`
- **Interfaces**: `useRescheduleCaptacao() → UseMutationResult`
- **Dependencies**: supabase, MAX_RESCHEDULES, RESCHEDULE_MIN_HOURS

### CaptacaoPopover

- **Purpose**: Show captacao details on event click + reschedule action
- **Location**: `src/features/agenda/components/captacao-popover.tsx`
- **Interfaces**: `{ captacao: CaptacaoWithRelations; anchor: { x: number; y: number }; onClose; onReschedule }`
- **Dependencies**: Radix Popover, design tokens

### RescheduleDialog

- **Purpose**: Form for new date + mandatory justification
- **Location**: `src/features/agenda/components/reschedule-dialog.tsx`
- **Interfaces**: `{ captacao: CaptacaoWithRelations; open: boolean; onOpenChange; onSuccess }`
- **Dependencies**: Radix Dialog, React Hook Form, Zod, useRescheduleCaptacao

### FilmmakerFilter

- **Purpose**: Dropdown to filter by filmmaker (admin only)
- **Location**: `src/features/agenda/components/filmmaker-filter.tsx`
- **Interfaces**: `{ value: string | null; onChange: (id: string | null) => void }`
- **Dependencies**: Radix Select, useFilmmakers hook

### ScheduleCaptacaoSection

- **Purpose**: Inline section in CardDetailSheet for scheduling a captacao when card is in `marcando_captacao`
- **Location**: `src/features/agenda/components/schedule-captacao-section.tsx`
- **Interfaces**: `{ cardId: string; onSuccess: () => void }`
- **Dependencies**: useCreateCaptacao, date input, location input

### mapCaptacaoToEvent (utility)

- **Purpose**: Transform CaptacaoWithRelations into FullCalendar EventInput
- **Location**: `src/features/agenda/lib/calendar-utils.ts`
- **Interfaces**: `mapCaptacaoToEvent(captacao: CaptacaoWithRelations) → EventInput`

---

## Data Models

### CaptacaoWithRelations

```typescript
interface CaptacaoWithRelations {
  id: string
  card_id: string
  scheduled_at: string
  location: string | null
  status: CaptacaoStatus  // 'confirmed' | 'rescheduled' | 'cancelled'
  reschedule_count: number
  notes: string | null
  created_at: string
  updated_at: string
  card: {
    id: string
    pipeline_type: PipelineType
    assignee_id: string | null
    project: {
      id: string
      title: string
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
}
```

No new database tables. Uses existing `captacoes` table with joins.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|---|---|---|
| Supabase query fails | TanStack Query error state | "Erro ao carregar agenda" + retry |
| Schedule fails | Mutation error | Toast "Erro ao agendar captacao" |
| Reschedule fails | Mutation error | Toast "Erro ao reagendar" |
| Date in past | Zod validation | Inline form error |
| Reschedule limit reached | UI disables button | "Limite de reagendamentos atingido" |

---

## Tech Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| FullCalendar dark theme | CSS overrides file | FullCalendar has no dark mode built-in; CSS vars map to our tokens |
| Captacao popover vs dialog | Radix Popover on event click | Lighter, contextual; dialog only for reschedule form |
| Schedule from pipeline only | ScheduleCaptacaoSection in CardDetailSheet | Prevents orphan captacoes, maintains card→captacao link |
| Filmmaker filter | Radix Select in header | Simple, admin-only, no complex state |

---

## File Map

### New files

| File | Responsibility |
|------|---------------|
| `src/features/agenda/agenda-page.tsx` | Page with FullCalendar + state |
| `src/features/agenda/types.ts` | CaptacaoWithRelations type |
| `src/features/agenda/hooks/use-captacoes.ts` | Query captacoes with joins |
| `src/features/agenda/hooks/use-create-captacao.ts` | Create captacao mutation |
| `src/features/agenda/hooks/use-reschedule-captacao.ts` | Reschedule mutation |
| `src/features/agenda/components/captacao-popover.tsx` | Event click detail popover |
| `src/features/agenda/components/reschedule-dialog.tsx` | Reschedule form dialog |
| `src/features/agenda/components/filmmaker-filter.tsx` | Admin filmmaker dropdown |
| `src/features/agenda/components/schedule-captacao-section.tsx` | Scheduling section for CardDetailSheet |
| `src/features/agenda/lib/calendar-utils.ts` | mapCaptacaoToEvent + status colors |
| `src/styles/agenda-calendar.css` | FullCalendar dark theme overrides |

### Modified files

| File | Change |
|------|--------|
| `src/features/pipelines/shared/components/card-detail-sheet.tsx` | Add ScheduleCaptacaoSection when stage is `marcando_captacao` |
| `src/app/router.tsx` | Import AgendaPage, replace PageShell at `/agenda` |
| `src/styles/globals.css` | Import agenda-calendar.css |
