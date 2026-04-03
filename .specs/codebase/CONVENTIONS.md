# Code Conventions

## Naming Conventions

**Files:**
kebab-case for all files: `kanban-board.tsx`, `use-kanban-cards.ts`, `card-detail-sheet.tsx`

**Components:**
PascalCase: `KanbanBoard`, `CardDetailSheet`, `RequireAuth`, `CreateCardDialog`

**Hooks:**
camelCase with `use` prefix: `useKanbanCards`, `useMoveCard`, `useAuthInit`, `useCurrentUser`

**Types/Interfaces:**
PascalCase: `StageConfig`, `PipelineConfig`, `KanbanCardWithRelations`, `CardsByStage`

**Constants:**
SCREAMING_SNAKE_CASE for config maps, camelCase for simple values:
`PIPELINE_CONFIGS`, `ROLE_LABELS`, `SLA_AT_RISK_THRESHOLD`

**Database columns:**
snake_case matching Postgres: `stage_entered_at`, `sla_status`, `pipeline_type`

## Code Organization

**Import ordering:**
1. React / framework imports
2. Third-party libraries
3. `@/shared/` imports
4. Feature-local imports
5. Types (with `type` keyword)

**File structure (component files):**
1. Imports
2. Types/interfaces (if file-local)
3. Main export component
4. Helper components (private)

**File structure (hook files):**
1. Imports
2. Helper functions (private)
3. Exported hooks

## Type Safety

- TypeScript strict mode with `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`
- Explicit `type` imports via `verbatimModuleSyntax`
- Zod for runtime validation at boundaries (forms, search params)
- Row types mirror Postgres schema exactly (database.ts)
- Insert types: `Omit<Row, 'id' | 'created_at' | 'updated_at'>`
- Update types: `Partial<InsertType>`

## Error Handling

- Supabase queries: check `error` field, `console.error` on failure
- Auth: safety timeout (5s) to prevent stuck loading states
- No global error boundary yet (concern)

## Styling

- Dark-first design system via Tailwind v4 `@theme` in `globals.css`
- Semantic tokens: `background`, `surface`, `surface-raised`, `foreground`, `foreground-muted`, `foreground-subtle`
- oklch color space for perceptual uniformity
- SLA-specific tokens: `sla-ok`, `sla-at-risk`, `sla-overdue`
- Tailwind classes inline (no CSS modules, no styled-components)
- `cn()` utility for conditional class merging (clsx + tailwind-merge)

## Comments

- Minimal. Section headers use `// -- Section Name --` format
- No JSDoc on components or hooks
- Config maps are self-documenting via typed interfaces
