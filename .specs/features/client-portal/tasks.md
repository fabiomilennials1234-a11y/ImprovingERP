# Client Portal Tasks

**Design**: `.specs/features/client-portal/design.md`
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
T6 → T7
```

---

## Task Breakdown

### T1: Create types

**What**: ApprovalWithCard type.
**Where**: `src/features/portal/types.ts`
**Depends on**: None
**Commit**: `feat(portal): add types`

**Done when**:
- [ ] ApprovalWithCard type with card→project→client joins
- [ ] pnpm typecheck passes

**Tests**: none
**Gate**: quick

---

### T2: Create all hooks (5)

**What**: usePendingApprovals, useApprovalHistory, useSubmitFeedback, useMyFeedbacks, useCompletedProjects.
**Where**: `src/features/portal/hooks/` (5 files)
**Depends on**: T1
**Commit**: `feat(portal): add portal hooks`

**Done when**:
- [ ] usePendingApprovals: approvals where approver_id = current user, approver_role='cliente', status='pending', with card→project→client joins
- [ ] useApprovalHistory: approvals where approver_id = current user, status != 'pending', with card joins, ordered desc
- [ ] useSubmitFeedback: insert into feedbacks(project_id, client_id, rating, text), invalidates feedbacks queries
- [ ] useMyFeedbacks: feedbacks where client_id matches current user's client, with project join for title
- [ ] useCompletedProjects: projects of current user's client that have completed cards AND no feedback yet
- [ ] pnpm typecheck && pnpm lint pass

**Tests**: none
**Gate**: quick

---

### T3: Create PendingApprovalCard component [P]

**What**: Card showing project needing approval with approve/reject actions.
**Where**: `src/features/portal/components/pending-approval-card.tsx`
**Depends on**: T2
**Reuses**: useApproveCard, useRejectCard from pipelines
**Requirement**: PRT-01
**Commit**: `feat(portal): add PendingApprovalCard`

**Done when**:
- [ ] Shows project title, pipeline badge, time waiting
- [ ] "Aprovar" button (success) calls useApproveCard + auto-transition if needed
- [ ] "Rejeitar" opens inline textarea for mandatory feedback, then calls useRejectCard
- [ ] Success toast, card disappears from list
- [ ] pnpm typecheck passes

**Tests**: none
**Gate**: quick

---

### T4: Create FeedbackDialog + StarRating components [P]

**What**: Dialog with interactive star rating and text input for feedback.
**Where**: `src/features/portal/components/feedback-dialog.tsx`, `src/features/portal/components/star-rating.tsx`
**Depends on**: T2
**Requirement**: PRT-02
**Commit**: `feat(portal): add FeedbackDialog and StarRating`

**Done when**:
- [ ] StarRating: 5 clickable stars, filled/unfilled state, hover preview
- [ ] FeedbackDialog: project title read-only, StarRating, optional text, submit
- [ ] Calls useSubmitFeedback mutation
- [ ] Success toast + close dialog
- [ ] pnpm typecheck passes

**Tests**: none
**Gate**: quick

---

### T5: Create history sections [P]

**What**: ApprovalHistory and FeedbackHistory sections for the portal page.
**Where**: `src/features/portal/components/approval-history.tsx`, `src/features/portal/components/feedback-history.tsx`
**Depends on**: T2
**Requirement**: PRT-03, PRT-04
**Commit**: `feat(portal): add approval and feedback history sections`

**Done when**:
- [ ] ApprovalHistory: list of past approvals with status badge (approved/rejected), date, feedback text
- [ ] FeedbackHistory: list of feedbacks with project title, star display, text, date
- [ ] Both hidden when empty
- [ ] pnpm typecheck passes

**Tests**: none
**Gate**: quick

---

### T6: Create PortalPage and wire all

**What**: Page orchestrating pending approvals, feedback, and history sections.
**Where**: `src/features/portal/portal-page.tsx`
**Depends on**: T3, T4, T5
**Commit**: `feat(portal): add PortalPage`

**Done when**:
- [ ] "Aprovacoes Pendentes" section with PendingApprovalCards
- [ ] "Dar Feedback" section with completed projects + FeedbackDialog trigger
- [ ] "Historico" with ApprovalHistory + FeedbackHistory
- [ ] Empty/loading/error states
- [ ] pnpm typecheck passes

**Tests**: none
**Gate**: quick

---

### T7: Wire to router + build gate

**What**: Replace PageShell at /portal with PortalPage, full build gate.
**Where**: `src/app/router.tsx`
**Depends on**: T6
**Commit**: `feat(portal): wire PortalPage to /portal route`

**Done when**:
- [ ] /portal renders PortalPage
- [ ] pnpm typecheck && pnpm lint && pnpm test && pnpm build pass
- [ ] >= 25 tests pass

**Tests**: none
**Gate**: build

---

## Parallel Execution Map
```
Phase 1: T1 → T2
Phase 2: T3 [P], T4 [P], T5 [P]
Phase 3: T6 → T7
```
