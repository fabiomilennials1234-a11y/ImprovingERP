# Agenda Filmmaker Tasks

**Design**: `.specs/features/agenda-filmmaker/design.md`
**Status**: Draft

---

## Execution Plan

### Phase 1: Foundation (Sequential)

```
T1 → T2 → T3
```

### Phase 2: Components (Parallel)

```
       ┌→ T4 [P] ─┐
T3 ──→ ┼→ T5 [P] ─┼──→ T8
       ├→ T6 [P] ─┤
       └→ T7 [P] ─┘
```

### Phase 3: Integration (Sequential)

```
T8 → T9 → T10
```

---

## Task Breakdown

### T1: Create types and calendar utilities

**What**: Define CaptacaoWithRelations type and mapCaptacaoToEvent utility function.
**Where**: `src/features/agenda/types.ts`, `src/features/agenda/lib/calendar-utils.ts`
**Depends on**: None
**Reuses**: `CaptacaoStatus`, `PipelineType` from `@/shared/types`, FullCalendar `EventInput` type
**Requirement**: AGD-01

**Done when**:
- [ ] `CaptacaoWithRelations` type defined with card→project→client→assignee joins
- [ ] `mapCaptacaoToEvent(captacao)` returns FullCalendar `EventInput` with: title as client name, start as scheduled_at, color by status (confirmed=success, rescheduled=warning, cancelled=danger), extendedProps with full captacao data
- [ ] Status color map exported for reuse
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (types + simple mapping)
**Gate**: quick
**Commit**: `feat(agenda): add types and calendar utilities`

---

### T2: Create query and mutation hooks

**What**: useCaptacoes query hook with joins and filmmaker filter, useCreateCaptacao mutation, useRescheduleCaptacao mutation.
**Where**: `src/features/agenda/hooks/use-captacoes.ts`, `src/features/agenda/hooks/use-create-captacao.ts`, `src/features/agenda/hooks/use-reschedule-captacao.ts`
**Depends on**: T1
**Reuses**: Query pattern from `use-kanban-cards.ts`, mutation pattern from pipeline hooks, `MAX_RESCHEDULES`, `RESCHEDULE_MIN_HOURS` from constants
**Requirement**: AGD-01, AGD-02, AGD-03

**Done when**:
- [ ] `useCaptacoes(filmmakerFilter?)` fetches captacoes with card(id, pipeline_type, assignee_id, project(id, title, client(id, name)), assignee(id, full_name, avatar_url)) joins
- [ ] When filmmakerFilter is set, query filters by card.assignee_id
- [ ] `useCreateCaptacao()` inserts captacao + moves card to `captacao_marcada` via two sequential Supabase calls, invalidates both captacoes and kanban_cards queries
- [ ] `useRescheduleCaptacao()` updates scheduled_at, increments reschedule_count, sets status to 'rescheduled', saves justification to notes, moves card to `captacao_remarcada`, validates reschedule_count < MAX_RESCHEDULES and new date >= RESCHEDULE_MIN_HOURS from now
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (hooks)
**Gate**: quick
**Commit**: `feat(agenda): add captacao query and mutation hooks`

---

### T3: Create FullCalendar dark theme CSS

**What**: CSS overrides to make FullCalendar match the dark-first design system.
**Where**: `src/styles/agenda-calendar.css`
**Depends on**: T1
**Reuses**: Design tokens from `globals.css`
**Requirement**: AGD-01

**Done when**:
- [ ] FullCalendar backgrounds use `var(--color-surface)` and `var(--color-surface-raised)`
- [ ] Text colors use `var(--color-foreground)` and `var(--color-foreground-muted)`
- [ ] Borders use `var(--color-border)` and `var(--color-border-subtle)`
- [ ] Today highlight uses `var(--color-accent-muted)`
- [ ] Event backgrounds use status-based colors
- [ ] Toolbar buttons styled to match design system
- [ ] CSS imported in `src/styles/globals.css`
- [ ] No build errors: `pnpm build`

**Tests**: none (CSS)
**Gate**: quick
**Commit**: `feat(agenda): add FullCalendar dark theme CSS`

---

### T4: Create CaptacaoPopover component [P]

**What**: Popover showing captacao details on calendar event click. Shows client name, project title, date/time, location, status badge, reschedule count, and action buttons.
**Where**: `src/features/agenda/components/captacao-popover.tsx`
**Depends on**: T3
**Reuses**: Radix Popover, design tokens, cn()
**Requirement**: AGD-04

**Done when**:
- [ ] Popover shows: client name, project title, formatted date/time, location (if set), status badge (confirmed/rescheduled), reschedule count "X/2 reagendamentos"
- [ ] "Reagendar" button visible when reschedule_count < MAX_RESCHEDULES, disabled otherwise with "Limite atingido" text
- [ ] "Ver Card" button navigates to pipeline (link to `/pipeline/{pipeline_type}`)
- [ ] Close button and click-outside-to-close behavior
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(agenda): add CaptacaoPopover component`

---

### T5: Create RescheduleDialog component [P]

**What**: Dialog form for rescheduling a captacao with new date/time and mandatory justification.
**Where**: `src/features/agenda/components/reschedule-dialog.tsx`
**Depends on**: T3
**Reuses**: Radix Dialog, React Hook Form + Zod, useRescheduleCaptacao, design tokens
**Requirement**: AGD-03

**Done when**:
- [ ] Dialog with date/time input and justification textarea (required)
- [ ] Zod validation: date must be >= RESCHEDULE_MIN_HOURS (48h) from now, justification must be non-empty
- [ ] Submit calls useRescheduleCaptacao mutation
- [ ] Success: close dialog + success toast
- [ ] Error: error toast, dialog stays open
- [ ] Loading state on submit button
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(agenda): add RescheduleDialog component`

---

### T6: Create FilmmakerFilter component [P]

**What**: Radix Select dropdown to filter calendar by filmmaker. Only visible to admins.
**Where**: `src/features/agenda/components/filmmaker-filter.tsx`
**Depends on**: T3
**Reuses**: Radix Select, supabase query for filmmakers, design tokens
**Requirement**: AGD-05

**Done when**:
- [ ] Fetches list of active users with role 'filmmaker' from Supabase
- [ ] Renders Radix Select with "Todos" option + filmmaker names
- [ ] Calls `onChange(filmmakerIdOrNull)` on selection
- [ ] Styled to match design system (dark theme, accent on selected)
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(agenda): add FilmmakerFilter component`

---

### T7: Create ScheduleCaptacaoSection component [P]

**What**: Inline section for CardDetailSheet to schedule a captacao when card is in `marcando_captacao` stage.
**Where**: `src/features/agenda/components/schedule-captacao-section.tsx`
**Depends on**: T3
**Reuses**: useCreateCaptacao, design tokens, date input pattern
**Requirement**: AGD-02

**Done when**:
- [ ] Section with date/time input and optional location text input
- [ ] Validation: date must be in the future
- [ ] Submit creates captacao + moves card to captacao_marcada
- [ ] Success toast: "Captacao agendada"
- [ ] Error toast: "Erro ao agendar"
- [ ] Loading state on button
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(agenda): add ScheduleCaptacaoSection component`

---

### T8: Create AgendaPage and wire components

**What**: Page component with FullCalendar, filmmaker filter, captacao popover, and reschedule dialog orchestration.
**Where**: `src/features/agenda/agenda-page.tsx`
**Depends on**: T4, T5, T6, T7
**Reuses**: useCaptacoes, useCurrentUser, useHasRole, mapCaptacaoToEvent, FullCalendar, all agenda components
**Requirement**: AGD-01, AGD-04, AGD-05

**Done when**:
- [ ] Page renders FullCalendar with dayGridMonth default, week + day views available
- [ ] Events from useCaptacoes mapped via mapCaptacaoToEvent
- [ ] Admin sees all events + FilmmakerFilter in header; filmmaker sees only own events
- [ ] eventClick opens CaptacaoPopover positioned near the clicked event
- [ ] eventContent renders custom JSX: client name + location icon + status dot
- [ ] "Reagendar" in popover opens RescheduleDialog
- [ ] Loading/error states handled
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (page component)
**Gate**: quick
**Commit**: `feat(agenda): add AgendaPage with FullCalendar and all components`

---

### T9: Integrate ScheduleCaptacaoSection into CardDetailSheet

**What**: Add ScheduleCaptacaoSection to the card detail sheet when card is a filmmaker card in `marcando_captacao` stage.
**Where**: `src/features/pipelines/shared/components/card-detail-sheet.tsx` (modify)
**Depends on**: T8
**Reuses**: ScheduleCaptacaoSection, PIPELINE_CONFIGS
**Requirement**: AGD-02

**Done when**:
- [ ] When card.pipeline_type is 'filmmaker' and card.stage is 'marcando_captacao', a "Agendar Captacao" section appears in the detail sheet
- [ ] Section is positioned above the existing approval section
- [ ] When card is in any other stage, section does not render
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (modification)
**Gate**: quick
**Commit**: `feat(agenda): integrate scheduling section into CardDetailSheet`

---

### T10: Wire AgendaPage to router and final build gate

**What**: Replace PageShell at `/agenda` with AgendaPage, run full build gate.
**Where**: `src/app/router.tsx` (modify)
**Depends on**: T9
**Requirement**: AGD-01, AGD-02, AGD-03, AGD-04, AGD-05

**Done when**:
- [ ] Route `/agenda` renders `<AgendaPage />` instead of `<PageShell title="Agenda" />`
- [ ] Import added for AgendaPage
- [ ] Gate check passes: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- [ ] Test count: >= 25 tests pass (no regressions)

**Tests**: none (router config)
**Gate**: build
**Commit**: `feat(agenda): wire AgendaPage to /agenda route`

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2 ──→ T3

Phase 2 (Parallel):
  T3 complete, then:
    ├── T4 [P]  CaptacaoPopover
    ├── T5 [P]  RescheduleDialog
    ├── T6 [P]  FilmmakerFilter        } Can run simultaneously
    └── T7 [P]  ScheduleCaptacaoSection

Phase 3 (Sequential):
  T4, T5, T6, T7 complete, then:
    T8 ──→ T9 ──→ T10
```

---

## Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: Types + calendar utils | 2 files, 1 concept | ✅ Granular |
| T2: 3 hooks | 3 files, related mutations | ⚠️ OK (cohesive CRUD) |
| T3: Dark theme CSS | 1 file | ✅ Granular |
| T4: CaptacaoPopover | 1 component | ✅ Granular |
| T5: RescheduleDialog | 1 component | ✅ Granular |
| T6: FilmmakerFilter | 1 component | ✅ Granular |
| T7: ScheduleCaptacaoSection | 1 component | ✅ Granular |
| T8: AgendaPage | 1 page component | ✅ Granular |
| T9: CardDetailSheet integration | 1 file modification | ✅ Granular |
| T10: Router + build gate | 1 file + verification | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | Start of Phase 1 | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T1 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T3 | T3 → T5 | ✅ Match |
| T6 | T3 | T3 → T6 | ✅ Match |
| T7 | T3 | T3 → T7 | ✅ Match |
| T8 | T4, T5, T6, T7 | T4,T5,T6,T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T9 | T9 → T10 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer | Matrix Requires | Task Says | Status |
|------|-----------|-----------------|-----------|--------|
| T1 | Types + utility | none | none | ✅ OK |
| T2 | React hooks | none | none | ✅ OK |
| T3 | CSS | none | none | ✅ OK |
| T4 | React component | none | none | ✅ OK |
| T5 | React component | none | none | ✅ OK |
| T6 | React component | none | none | ✅ OK |
| T7 | React component | none | none | ✅ OK |
| T8 | React component | none | none | ✅ OK |
| T9 | React component mod | none | none | ✅ OK |
| T10 | Router config | none | none | ✅ OK |
