# Client Portal Design

**Spec**: `.specs/features/client-portal/spec.md`
**Context**: `.specs/features/client-portal/context.md`
**Status**: Draft

---

## Architecture Overview

```
PortalPage (/portal — cliente role)
├── usePendingApprovals()         → approvals where approver_role='cliente', status='pending'
├── PendingApprovalCard (per row) → approve/reject inline
│   └── useApproveCard / useRejectCard  (reuse from pipelines)
│   └── useAutoTransition               (reuse from pipelines)
├── FeedbackDialog                → rating + text
│   └── useSubmitFeedback()       → mutation
├── ApprovalHistory section       → past approvals
│   └── useApprovalHistory()
└── FeedbackHistory section       → past feedbacks
    └── useMyFeedbacks()
```

---

## Code Reuse Analysis

| Component | Location | How to Use |
|-----------|----------|------------|
| useApproveCard | `src/features/pipelines/shared/hooks/use-card-approval.ts` | Reuse directly for approving |
| useRejectCard | `src/features/pipelines/shared/hooks/use-card-approval.ts` | Reuse directly for rejecting |
| useAutoTransition | `src/features/pipelines/shared/hooks/use-auto-transition.ts` | Trigger after approval if terminal |
| Approval type | `src/shared/types/database.ts` | Already defined |
| Feedback type | `src/shared/types/database.ts` | Already defined |
| Radix Dialog | `@radix-ui/react-dialog` | FeedbackDialog |
| cn() | `src/shared/lib/cn.ts` | Conditional classes |

---

## Components

### PortalPage
- **Purpose**: Page shell with sections: pending approvals, feedback, history
- **Location**: `src/features/portal/portal-page.tsx`

### PendingApprovalCard
- **Purpose**: Card showing project awaiting approval with approve/reject actions
- **Location**: `src/features/portal/components/pending-approval-card.tsx`
- **Interfaces**: `{ approval: ApprovalWithCard; onApproved: () => void }`

### FeedbackDialog
- **Purpose**: Dialog with star rating + text for submitting feedback
- **Location**: `src/features/portal/components/feedback-dialog.tsx`
- **Interfaces**: `{ projectId: string; clientId: string; projectTitle: string; open; onOpenChange }`

### StarRating
- **Purpose**: Interactive 1-5 star rating input
- **Location**: `src/features/portal/components/star-rating.tsx`
- **Interfaces**: `{ value: number; onChange: (rating: number) => void }`

### usePendingApprovals (hook)
- **Purpose**: Fetch pending approvals for current client user
- **Location**: `src/features/portal/hooks/use-pending-approvals.ts`

### useApprovalHistory (hook)
- **Purpose**: Fetch past (non-pending) approvals
- **Location**: `src/features/portal/hooks/use-approval-history.ts`

### useSubmitFeedback (hook)
- **Purpose**: Create feedback record
- **Location**: `src/features/portal/hooks/use-submit-feedback.ts`

### useMyFeedbacks (hook)
- **Purpose**: Fetch client's past feedbacks
- **Location**: `src/features/portal/hooks/use-my-feedbacks.ts`

### useCompletedProjects (hook)
- **Purpose**: Fetch projects eligible for feedback (completed, no feedback yet)
- **Location**: `src/features/portal/hooks/use-completed-projects.ts`

---

## Data Models

### ApprovalWithCard
```typescript
interface ApprovalWithCard {
  id: string
  card_id: string
  approver_role: string
  approver_id: string | null
  status: ApprovalStatus
  feedback: string | null
  created_at: string
  card: {
    id: string
    pipeline_type: PipelineType
    stage: string
    project: {
      id: string
      title: string
      client: { id: string; name: string }
    }
  }
}
```

---

## File Map

### New files
| File | Responsibility |
|------|---------------|
| `src/features/portal/types.ts` | ApprovalWithCard type |
| `src/features/portal/hooks/use-pending-approvals.ts` | Pending approvals query |
| `src/features/portal/hooks/use-approval-history.ts` | Past approvals query |
| `src/features/portal/hooks/use-submit-feedback.ts` | Feedback mutation |
| `src/features/portal/hooks/use-my-feedbacks.ts` | Feedbacks query |
| `src/features/portal/hooks/use-completed-projects.ts` | Eligible projects query |
| `src/features/portal/components/pending-approval-card.tsx` | Approval card with actions |
| `src/features/portal/components/feedback-dialog.tsx` | Rating + text dialog |
| `src/features/portal/components/star-rating.tsx` | Star rating input |
| `src/features/portal/portal-page.tsx` | Portal page |

### Modified files
| File | Change |
|------|--------|
| `src/app/router.tsx` | Replace PageShell at /portal |
