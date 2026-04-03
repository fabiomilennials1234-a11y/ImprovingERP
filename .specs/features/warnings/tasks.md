# Warnings Tasks

**Design**: `.specs/features/warnings/design.md`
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
T2 ──→ ┼→ T4 [P] ─┼──→ T6
       └→ T5 [P] ─┘
```

### Phase 3: Integration (Sequential)

```
T6 → T7 → T8
```

---

## Task Breakdown

### T1: Create types and level utilities

**What**: WarningWithIssuer type, level labels, nextLevel helper.
**Where**: `src/features/warnings/types.ts`
**Depends on**: None
**Reuses**: `WarningLevel` from `@/shared/types`
**Requirement**: WRN-01

**Done when**:
- [ ] `WarningWithIssuer` type with issuer join
- [ ] `WARNING_LEVEL_LABELS` map
- [ ] `nextLevel(currentCount)` returns next WarningLevel or null if >= 3
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add types and level utilities`

---

### T2: Create all hooks

**What**: useMyWarnings, useWarningCount, useIssueWarning, useAcknowledgeWarning, useUnacknowledgedCount.
**Where**: `src/features/warnings/hooks/` (5 files)
**Depends on**: T1
**Reuses**: Query/mutation patterns from existing hooks
**Requirement**: WRN-01, WRN-02, WRN-03, WRN-04

**Done when**:
- [ ] `useMyWarnings()` fetches warnings for current user with issuer(id, full_name) join, ordered by created_at desc
- [ ] `useWarningCount(userId)` returns count of warnings for a specific user
- [ ] `useIssueWarning()` inserts warning with auto-calculated level + creates notification for user, invalidates warning queries
- [ ] `useAcknowledgeWarning()` sets acknowledged_at = now(), invalidates queries
- [ ] `useUnacknowledgedCount()` returns count where user_id = current user and acknowledged_at is null
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add warning hooks`

---

### T3: Create WarningCard component [P]

**What**: Single warning display with level badge, justification, issuer, dates, ack button.
**Where**: `src/features/warnings/components/warning-card.tsx`
**Depends on**: T2
**Reuses**: WARNING_LEVEL_LABELS, design tokens, cn()
**Requirement**: WRN-02, WRN-03

**Done when**:
- [ ] Level badge with color: 1a=warning, 2a=warning, 3a=danger
- [ ] Justification text, issued by admin name, created_at date
- [ ] Unacknowledged: "Li e estou ciente" button
- [ ] Acknowledged: shows acknowledged_at date in muted text, no button
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add WarningCard component`

---

### T4: Create IssueWarningDialog component [P]

**What**: Admin dialog to issue warning with auto-calculated level and justification.
**Where**: `src/features/warnings/components/issue-warning-dialog.tsx`
**Depends on**: T2
**Reuses**: Radix Dialog, useIssueWarning, useWarningCount, nextLevel, WARNING_LEVEL_LABELS
**Requirement**: WRN-01

**Done when**:
- [ ] Dialog shows collaborator name (read-only), auto-calculated level, justification textarea (required)
- [ ] When count >= 3, dialog shows "Limite atingido" and disables submit
- [ ] Submit creates warning + shows success toast
- [ ] Error shows error toast, dialog stays open
- [ ] Loading state on button
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add IssueWarningDialog component`

---

### T5: Create WarningBadge component [P]

**What**: Header badge showing unacknowledged count for collaborators.
**Where**: `src/features/warnings/components/warning-badge.tsx`
**Depends on**: T2
**Reuses**: useUnacknowledgedCount, useHasRole, design tokens
**Requirement**: WRN-04

**Done when**:
- [ ] Shows danger-colored badge with count when unacknowledged > 0
- [ ] Hidden when count is 0
- [ ] Hidden for admin and cliente roles (only staff gets warnings)
- [ ] Uses AlertTriangle icon from lucide
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add WarningBadge component`

---

### T6: Create WarningsPage and wire components

**What**: Page listing own warnings with WarningCards and acknowledge flow.
**Where**: `src/features/warnings/warnings-page.tsx`
**Depends on**: T3, T4, T5
**Reuses**: useMyWarnings, useAcknowledgeWarning, WarningCard
**Requirement**: WRN-02, WRN-03

**Done when**:
- [ ] Page header "Advertencias"
- [ ] List of WarningCards for current user
- [ ] Click "Li e estou ciente" calls useAcknowledgeWarning mutation
- [ ] Success: toast + card updates
- [ ] Empty state: "Nenhuma advertencia"
- [ ] Loading/error states
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): add WarningsPage`

---

### T7: Wire into layout and router

**What**: Replace WarningBadge placeholder, replace /warnings PageShell, update route access.
**Where**: `src/layouts/app-layout.tsx`, `src/app/router.tsx` (modify both)
**Depends on**: T6
**Requirement**: WRN-02, WRN-04

**Done when**:
- [ ] WarningBadge imported and replaces placeholder in app-layout.tsx
- [ ] /warnings route uses WarningsPage instead of PageShell
- [ ] /warnings accessible by admin + all staff roles (redator, filmmaker, editor)
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none
**Gate**: quick
**Commit**: `feat(warnings): wire into layout and router`

---

### T8: Final build gate

**What**: Full build gate verification.
**Where**: Project-wide
**Depends on**: T7

**Done when**:
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` passes
- [ ] Test count: >= 25 (no regressions)

**Tests**: none
**Gate**: build

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2

Phase 2 (Parallel):
  T2 complete, then:
    ├── T3 [P]  WarningCard
    ├── T4 [P]  IssueWarningDialog     } Can run simultaneously
    └── T5 [P]  WarningBadge

Phase 3 (Sequential):
  T3, T4, T5 complete, then:
    T6 ──→ T7 ──→ T8
```

---

## Validation Tables

### Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: Types + utils | 1 file | ✅ Granular |
| T2: 5 hooks | 5 files, cohesive | ⚠️ OK |
| T3: WarningCard | 1 component | ✅ Granular |
| T4: IssueWarningDialog | 1 component | ✅ Granular |
| T5: WarningBadge | 1 component | ✅ Granular |
| T6: WarningsPage | 1 page | ✅ Granular |
| T7: Layout + router | 2 file mods | ✅ Granular |
| T8: Build gate | Verification | ✅ Granular |

### Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | Start | ✅ Match |
| T2 | T1 | T1→T2 | ✅ Match |
| T3 | T2 | T2→T3 | ✅ Match |
| T4 | T2 | T2→T4 | ✅ Match |
| T5 | T2 | T2→T5 | ✅ Match |
| T6 | T3,T4,T5 | T3,T4,T5→T6 | ✅ Match |
| T7 | T6 | T6→T7 | ✅ Match |
| T8 | T7 | T7→T8 | ✅ Match |
