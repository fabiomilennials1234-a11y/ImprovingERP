# Warnings Design

**Spec**: `.specs/features/warnings/spec.md`
**Context**: `.specs/features/warnings/context.md`
**Status**: Draft

---

## Architecture Overview

```
WarningsPage (/warnings — collaborator)
├── useMyWarnings()              → TanStack Query
├── WarningCard (per row)        → level badge, justification, ack button
└── useAcknowledgeWarning()      → mutation

IssueWarningDialog (from admin context)
├── useIssueWarning()            → mutation (creates warning + notification)
├── useWarningCount(userId)      → query for auto-level
└── Form: level (auto), justification (required)

WarningBadge (header — collaborator)
├── useUnacknowledgedCount()     → TanStack Query
└── Badge with count
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| WarningBadge placeholder | `src/layouts/app-layout.tsx:81-84` | Replace with real component |
| Radix Dialog | `@radix-ui/react-dialog` | IssueWarningDialog |
| Warning type | `src/shared/types/database.ts:149-157` | Already defined |
| WarningLevel type | `src/shared/types/database.ts:13` | 'first' \| 'second' \| 'third' |
| NotificationType trigger | `supabase/migrations/00003_notification_triggers.sql` | Add warning trigger |
| cn() | `src/shared/lib/cn.ts` | Conditional classes |
| toast | `sonner` | Success/error toasts |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Notifications | Create notification on warning issue (reuse existing trigger pattern) |
| Auth | useCurrentUser for user_id, useHasRole for admin check |
| RLS | Existing policies: admin all, user select/update own |

---

## Components

### WarningsPage

- **Purpose**: List collaborator's own warnings with acknowledgement
- **Location**: `src/features/warnings/warnings-page.tsx`
- **Dependencies**: useMyWarnings, WarningCard
- **Reuses**: Page layout pattern from other features

### WarningCard

- **Purpose**: Single warning display with level badge, justification, admin name, dates, ack button
- **Location**: `src/features/warnings/components/warning-card.tsx`
- **Interfaces**: `{ warning: WarningWithIssuer; onAcknowledge: (id: string) => void }`

### IssueWarningDialog

- **Purpose**: Admin dialog to issue a warning with auto-calculated level
- **Location**: `src/features/warnings/components/issue-warning-dialog.tsx`
- **Interfaces**: `{ userId: string; userName: string; open: boolean; onOpenChange: (open: boolean) => void }`
- **Dependencies**: useIssueWarning, useWarningCount

### WarningBadge

- **Purpose**: Header badge showing unacknowledged warning count for collaborator
- **Location**: `src/features/warnings/components/warning-badge.tsx`
- **Dependencies**: useUnacknowledgedCount, useCurrentUser, useHasRole

### useMyWarnings (hook)

- **Purpose**: Fetch current user's warnings with issuer name
- **Location**: `src/features/warnings/hooks/use-my-warnings.ts`
- **Interfaces**: `useMyWarnings() → { data: WarningWithIssuer[]; isLoading; error }`

### useWarningCount (hook)

- **Purpose**: Count warnings for a specific user (admin use)
- **Location**: `src/features/warnings/hooks/use-warning-count.ts`
- **Interfaces**: `useWarningCount(userId: string) → { count: number; isLoading }`

### useIssueWarning (hook)

- **Purpose**: Create warning + notification
- **Location**: `src/features/warnings/hooks/use-issue-warning.ts`

### useAcknowledgeWarning (hook)

- **Purpose**: Set acknowledged_at on a warning
- **Location**: `src/features/warnings/hooks/use-acknowledge-warning.ts`

### useUnacknowledgedCount (hook)

- **Purpose**: Count unacknowledged warnings for current user
- **Location**: `src/features/warnings/hooks/use-unacknowledged-count.ts`

---

## Data Models

### WarningWithIssuer

```typescript
interface WarningWithIssuer {
  id: string
  user_id: string
  issued_by: string
  level: WarningLevel
  justification: string
  acknowledged_at: string | null
  created_at: string
  issuer: {
    id: string
    full_name: string
  }
}
```

### Level auto-calculation

```typescript
const LEVEL_ORDER: WarningLevel[] = ['first', 'second', 'third']
function nextLevel(currentCount: number): WarningLevel | null {
  return currentCount < 3 ? LEVEL_ORDER[currentCount] ?? null : null
}
```

### Warning level labels

```typescript
const WARNING_LEVEL_LABELS: Record<WarningLevel, string> = {
  first: '1a Advertencia',
  second: '2a Advertencia',
  third: '3a Advertencia',
}
```

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|---|---|---|
| Issue warning fails | Mutation error | Toast "Erro ao emitir advertencia" |
| Acknowledge fails | Mutation error | Toast error, button stays |
| User has 3 warnings | Disable button | "Limite atingido" |
| Admin tries to warn self | Client-side check | Button hidden/disabled |

---

## File Map

### New files

| File | Responsibility |
|------|---------------|
| `src/features/warnings/types.ts` | WarningWithIssuer, level labels, nextLevel |
| `src/features/warnings/hooks/use-my-warnings.ts` | Query own warnings |
| `src/features/warnings/hooks/use-warning-count.ts` | Count for a user |
| `src/features/warnings/hooks/use-issue-warning.ts` | Create warning mutation |
| `src/features/warnings/hooks/use-acknowledge-warning.ts` | Acknowledge mutation |
| `src/features/warnings/hooks/use-unacknowledged-count.ts` | Unacknowledged count |
| `src/features/warnings/components/warning-card.tsx` | Warning display row |
| `src/features/warnings/components/issue-warning-dialog.tsx` | Admin issue dialog |
| `src/features/warnings/components/warning-badge.tsx` | Header badge |
| `src/features/warnings/warnings-page.tsx` | /warnings page |

### Modified files

| File | Change |
|------|--------|
| `src/layouts/app-layout.tsx` | Replace WarningBadge placeholder |
| `src/app/router.tsx` | Replace PageShell at /warnings with WarningsPage |
