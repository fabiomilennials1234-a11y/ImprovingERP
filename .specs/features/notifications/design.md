# Notifications Design

**Spec**: `.specs/features/notifications/spec.md`
**Context**: `.specs/features/notifications/context.md`
**Status**: Draft

---

## Architecture Overview

```
NotificationBell (header)
├── useUnreadCount()                → TanStack Query + Realtime
├── Badge with count
└── onClick → NotificationDropdown
    ├── useNotifications()          → TanStack Query (20 most recent)
    ├── NotificationItem (per row)  → icon, title, body, time, read status
    ├── "Marcar todas como lidas"   → useMarkAllRead mutation
    └── onClick item                → useMarkAsRead mutation

Database Triggers (server-side)
├── on kanban_cards UPDATE (sla_status change) → notify assignee
├── on approvals INSERT/UPDATE                 → notify approver or assignee
├── on kanban_cards UPDATE (stage change)      → notify assignee
└── pg_cron or edge function for captacao_reminder (24h before)
```

**Two layers:**
1. **Frontend**: Bell + dropdown + mark-as-read mutations, Realtime subscription
2. **Backend**: Postgres triggers that INSERT into notifications table on events

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| NotificationBell placeholder | `src/layouts/app-layout.tsx:73-79` | Replace with real component |
| Radix Popover | `@radix-ui/react-popover` | Dropdown anchored to bell |
| Notification type | `src/shared/types/database.ts:181-189` | Already defined |
| NotificationInsert type | `src/shared/types/database.ts:216` | For trigger output shape |
| supabase | `src/shared/lib/supabase.ts` | Queries + Realtime |
| cn() | `src/shared/lib/cn.ts` | Conditional classes |
| formatDistanceToNow | `date-fns` | Relative time display |
| Lucide icons | `lucide-react` | Type-specific icons |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Supabase Postgres | Triggers on kanban_cards, approvals tables |
| Supabase Realtime | Subscribe to notifications INSERT for live updates |
| TanStack Query | Cache unread count + notification list |
| App Layout | Replace NotificationBell placeholder |

---

## Components

### NotificationBell

- **Purpose**: Bell icon with unread badge, opens dropdown on click
- **Location**: `src/features/notifications/components/notification-bell.tsx`
- **Interfaces**: No props (reads from hooks)
- **Dependencies**: useUnreadCount, Radix Popover, NotificationDropdown
- **Reuses**: Replaces placeholder in app-layout.tsx

### NotificationDropdown

- **Purpose**: Popover content with notification list, mark-all-read button, empty state
- **Location**: `src/features/notifications/components/notification-dropdown.tsx`
- **Interfaces**: `{ onClose: () => void }`
- **Dependencies**: useNotifications, useMarkAsRead, useMarkAllRead, NotificationItem

### NotificationItem

- **Purpose**: Single notification row with icon, title, body, time, read indicator
- **Location**: `src/features/notifications/components/notification-item.tsx`
- **Interfaces**: `{ notification: Notification; onClick: () => void }`
- **Dependencies**: getNotificationIcon util, formatDistanceToNow

### useUnreadCount (hook)

- **Purpose**: Query unread count + Realtime subscription for live updates
- **Location**: `src/features/notifications/hooks/use-unread-count.ts`
- **Interfaces**: `useUnreadCount() → { count: number; isLoading: boolean }`
- **Dependencies**: supabase, TanStack Query, useCurrentUser

### useNotifications (hook)

- **Purpose**: Query 20 most recent notifications for current user
- **Location**: `src/features/notifications/hooks/use-notifications.ts`
- **Interfaces**: `useNotifications() → { data: Notification[]; isLoading; error }`
- **Dependencies**: supabase, TanStack Query

### useMarkAsRead (hook)

- **Purpose**: Mark single notification as read
- **Location**: `src/features/notifications/hooks/use-mark-as-read.ts`
- **Interfaces**: `useMarkAsRead() → UseMutationResult`
- **Dependencies**: supabase, invalidates unread count + notifications queries

### useMarkAllRead (hook)

- **Purpose**: Mark all unread notifications as read for current user
- **Location**: `src/features/notifications/hooks/use-mark-all-read.ts`
- **Interfaces**: `useMarkAllRead() → UseMutationResult`
- **Dependencies**: supabase, invalidates queries

### getNotificationMeta (utility)

- **Purpose**: Map notification type to icon, color, and label
- **Location**: `src/features/notifications/lib/notification-meta.ts`
- **Interfaces**: `getNotificationMeta(type: string) → { icon: LucideIcon; color: string; label: string }`

---

## Data Models

No new tables. Uses existing `notifications` table.

### Notification Types (string enum for `type` column)

```typescript
type NotificationType =
  | 'sla_at_risk'
  | 'sla_overdue'
  | 'approval_pending'
  | 'approval_approved'
  | 'approval_rejected'
  | 'card_moved'
  | 'captacao_reminder'
```

### Notification `data` JSONB shape

```typescript
interface NotificationData {
  card_id?: string
  project_id?: string
  project_title?: string
  client_name?: string
  pipeline_type?: string
  stage?: string
  approval_id?: string
  captacao_id?: string
}
```

---

## Database Triggers

### Migration: `supabase/migrations/00003_notification_triggers.sql`

**Trigger 1: SLA status change**
- ON UPDATE of `kanban_cards` WHERE `new.sla_status != old.sla_status`
- If `new.sla_status = 'at_risk'` → notify assignee
- If `new.sla_status = 'overdue'` → notify assignee + all admins

**Trigger 2: Approval created/updated**
- ON INSERT of `approvals` → notify approver (type: approval_pending)
- ON UPDATE of `approvals` WHERE `new.status != old.status` → notify card assignee (type: approval_approved or approval_rejected)

**Trigger 3: Card stage change**
- ON UPDATE of `kanban_cards` WHERE `new.stage != old.stage`
- Notify assignee (type: card_moved)
- Skip if actor is the assignee (don't self-notify)

**Note on captacao_reminder:** Requires a scheduled job (pg_cron or Edge Function) to check captacoes with `scheduled_at` within 24h. This is deferred to a separate task since it's a P2 complexity.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|---|---|---|
| Notifications query fails | TanStack Query retry | Badge shows stale count |
| Mark as read fails | Mutation error | Toast error, optimistic update reverts |
| Realtime disconnects | Auto-reconnect, refetch on reconnect | Brief stale data |
| Trigger fails | Postgres logs error, notification not created | Silent — user doesn't see notification |

---

## Tech Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Unread count query | `count` query with `is null` filter on read_at | Efficient, single number, no row fetching |
| Dropdown vs page | Radix Popover dropdown | Context says no /notifications page; dropdown keeps user in place |
| Trigger vs Edge Function | Postgres triggers for sync events, defer pg_cron for scheduled | Triggers are instant and reliable for DB events |
| Optimistic updates | Optimistic mark-as-read | Instant UI feedback, revert on error |
| Captacao reminder | Deferred | Requires pg_cron setup, out of P1 scope |

---

## File Map

### New files

| File | Responsibility |
|------|---------------|
| `supabase/migrations/00003_notification_triggers.sql` | Postgres triggers for auto-generating notifications |
| `src/features/notifications/lib/notification-meta.ts` | Type → icon/color/label mapping |
| `src/features/notifications/hooks/use-unread-count.ts` | Unread count query + Realtime |
| `src/features/notifications/hooks/use-notifications.ts` | Recent notifications query |
| `src/features/notifications/hooks/use-mark-as-read.ts` | Mark single read mutation |
| `src/features/notifications/hooks/use-mark-all-read.ts` | Mark all read mutation |
| `src/features/notifications/components/notification-bell.tsx` | Bell + badge + popover trigger |
| `src/features/notifications/components/notification-dropdown.tsx` | Dropdown content with list |
| `src/features/notifications/components/notification-item.tsx` | Single notification row |

### Modified files

| File | Change |
|------|--------|
| `src/layouts/app-layout.tsx` | Replace NotificationBell placeholder with real component |
