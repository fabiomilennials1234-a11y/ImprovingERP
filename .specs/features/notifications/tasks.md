# Notifications Tasks

**Design**: `.specs/features/notifications/design.md`
**Status**: Draft

---

## Execution Plan

### Phase 1: Foundation (Sequential)

```
T1 → T2
```

### Phase 2: Core (Parallel)

```
       ┌→ T3 [P] ─┐
T2 ──→ ┼→ T4 [P] ─┼──→ T7
       ├→ T5 [P] ─┤
       └→ T6 [P] ─┘
```

### Phase 3: Integration (Sequential)

```
T7 → T8 → T9
```

---

## Task Breakdown

### T1: Create notification meta utility and types

**What**: Map notification types to icons, colors, and labels.
**Where**: `src/features/notifications/lib/notification-meta.ts`
**Depends on**: None
**Reuses**: Lucide icons, design system colors
**Requirement**: NTF-05

**Done when**:
- [ ] `NotificationType` type exported with all 7 values
- [ ] `getNotificationMeta(type)` returns `{ icon, colorClass, label }` for each type
- [ ] sla_at_risk → Clock/warning, sla_overdue → AlertTriangle/danger, approval_pending → CheckCircle/accent, approval_approved → CheckCircle2/success, approval_rejected → XCircle/danger, card_moved → ArrowRight/info, captacao_reminder → Calendar/accent
- [ ] Fallback for unknown type
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (simple mapping)
**Gate**: quick
**Commit**: `feat(notifications): add notification meta utility`

---

### T2: Create query and mutation hooks

**What**: useUnreadCount (with Realtime), useNotifications, useMarkAsRead, useMarkAllRead hooks.
**Where**: `src/features/notifications/hooks/use-unread-count.ts`, `use-notifications.ts`, `use-mark-as-read.ts`, `use-mark-all-read.ts`
**Depends on**: T1
**Reuses**: Query pattern from existing hooks, supabase Realtime pattern
**Requirement**: NTF-01, NTF-02, NTF-03

**Done when**:
- [ ] `useUnreadCount()` queries `select count` from notifications where `user_id = current user` and `read_at is null`, subscribes to Realtime INSERT on notifications table to auto-invalidate
- [ ] `useNotifications()` queries 20 most recent notifications for current user, ordered by created_at desc
- [ ] `useMarkAsRead(id)` updates `read_at = now()` for single notification, optimistic update on cache
- [ ] `useMarkAllRead()` updates all unread notifications for current user, invalidates both queries
- [ ] All hooks use `useCurrentUser()` for user_id
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (hooks)
**Gate**: quick
**Commit**: `feat(notifications): add notification query and mutation hooks`

---

### T3: Create NotificationItem component [P]

**What**: Single notification row with type icon, title, body, relative time, and read indicator.
**Where**: `src/features/notifications/components/notification-item.tsx`
**Depends on**: T2
**Reuses**: getNotificationMeta, formatDistanceToNow from date-fns, cn(), design tokens
**Requirement**: NTF-02, NTF-05

**Done when**:
- [ ] Renders type-specific icon with correct color from getNotificationMeta
- [ ] Shows title (bold) and body (truncated to 2 lines, muted)
- [ ] Shows relative time ("2h atras") using formatDistanceToNow with ptBR locale
- [ ] Unread notifications have accent-muted left border or subtle background
- [ ] Read notifications have fully muted styling
- [ ] Clickable row calls onClick prop
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(notifications): add NotificationItem component`

---

### T4: Create database triggers migration [P]

**What**: Postgres triggers that auto-generate notifications on card/approval events.
**Where**: `supabase/migrations/00003_notification_triggers.sql`
**Depends on**: T2
**Reuses**: Existing table structure, user roles
**Requirement**: NTF-04

**Done when**:
- [ ] Trigger on kanban_cards UPDATE: when sla_status changes to 'at_risk', notify assignee; when 'overdue', notify assignee + all admins
- [ ] Trigger on approvals INSERT: notify approver (type: approval_pending) with card/project context in data jsonb
- [ ] Trigger on approvals UPDATE: when status changes, notify card assignee (approval_approved or approval_rejected)
- [ ] Trigger on kanban_cards UPDATE: when stage changes, notify assignee (card_moved), skip if no assignee
- [ ] All triggers populate data jsonb with card_id, project_title, client_name, pipeline_type, stage
- [ ] Triggers use SECURITY DEFINER to bypass RLS for inserting notifications
- [ ] No SQL syntax errors

**Tests**: none (SQL migration — tested manually via Supabase)
**Gate**: quick
**Commit**: `feat(notifications): add database triggers for auto-generating notifications`

---

### T5: Create NotificationDropdown component [P]

**What**: Popover content with notification list, mark-all-read header, empty state.
**Where**: `src/features/notifications/components/notification-dropdown.tsx`
**Depends on**: T2
**Reuses**: useNotifications, useMarkAsRead, useMarkAllRead, NotificationItem, Radix ScrollArea, design tokens
**Requirement**: NTF-02, NTF-03

**Done when**:
- [ ] Header with "Notificacoes" title and "Marcar todas como lidas" button (disabled when all read or loading)
- [ ] Scrollable list of up to 20 NotificationItems
- [ ] Clicking item calls useMarkAsRead + optional action (future: navigate to relevant page)
- [ ] Empty state: "Nenhuma notificacao" centered with Bell icon
- [ ] Loading state: subtle skeleton or spinner
- [ ] Fixed max-height with overflow scroll
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(notifications): add NotificationDropdown component`

---

### T6: Create NotificationBell component [P]

**What**: Bell icon with unread count badge, triggers popover.
**Where**: `src/features/notifications/components/notification-bell.tsx`
**Depends on**: T2
**Reuses**: useUnreadCount, Radix Popover, Bell icon from lucide, design tokens
**Requirement**: NTF-01

**Done when**:
- [ ] Renders Bell icon matching existing header button style
- [ ] When unread > 0: shows red dot with count (capped at "9+")
- [ ] When unread === 0: no badge
- [ ] Click opens Radix Popover with NotificationDropdown as content
- [ ] Popover anchored to bell, opens to the left (align end)
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (React component)
**Gate**: quick
**Commit**: `feat(notifications): add NotificationBell component`

---

### T7: Wire NotificationBell into AppLayout

**What**: Replace the placeholder NotificationBell in app-layout.tsx with the real component.
**Where**: `src/layouts/app-layout.tsx` (modify)
**Depends on**: T3, T4, T5, T6
**Reuses**: NotificationBell component
**Requirement**: NTF-01, NTF-02

**Done when**:
- [ ] Import NotificationBell from `@/features/notifications/components/notification-bell`
- [ ] Replace the placeholder `NotificationBell` function with the imported component
- [ ] Remove the old placeholder function
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (modification)
**Gate**: quick
**Commit**: `feat(notifications): wire NotificationBell into app layout`

---

### T8: Remove /notifications route

**What**: Remove the PageShell placeholder for /notifications since we use a dropdown instead.
**Where**: `src/app/router.tsx` (modify)
**Depends on**: T7
**Requirement**: NTF-01

**Done when**:
- [ ] Remove `notificationsRoute` definition and its PageShell
- [ ] Remove it from the route tree `addChildren` array
- [ ] No TypeScript errors: `pnpm typecheck`

**Tests**: none (router cleanup)
**Gate**: quick
**Commit**: `chore: remove /notifications route placeholder (using dropdown instead)`

---

### T9: Final build gate

**What**: Run full build gate to verify everything works.
**Where**: Project-wide
**Depends on**: T8

**Done when**:
- [ ] Gate check passes: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- [ ] Test count: >= 25 tests pass (no regressions)

**Tests**: none
**Gate**: build
**Commit**: No commit needed if clean

---

## Parallel Execution Map

```
Phase 1 (Sequential):
  T1 ──→ T2

Phase 2 (Parallel):
  T2 complete, then:
    ├── T3 [P]  NotificationItem
    ├── T4 [P]  Database triggers (SQL)
    ├── T5 [P]  NotificationDropdown      } Can run simultaneously
    └── T6 [P]  NotificationBell

Phase 3 (Sequential):
  T3, T4, T5, T6 complete, then:
    T7 ──→ T8 ──→ T9
```

---

## Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: Notification meta | 1 file, 1 concept | ✅ Granular |
| T2: 4 hooks | 4 files, related queries/mutations | ⚠️ OK (cohesive CRUD) |
| T3: NotificationItem | 1 component | ✅ Granular |
| T4: DB triggers migration | 1 SQL file | ✅ Granular |
| T5: NotificationDropdown | 1 component | ✅ Granular |
| T6: NotificationBell | 1 component | ✅ Granular |
| T7: AppLayout wiring | 1 file modification | ✅ Granular |
| T8: Router cleanup | 1 file modification | ✅ Granular |
| T9: Build gate | Verification only | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | Start | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T2 | T2 → T4 | ✅ Match |
| T5 | T2 | T2 → T5 | ✅ Match |
| T6 | T2 | T2 → T6 | ✅ Match |
| T7 | T3, T4, T5, T6 | T3,T4,T5,T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer | Matrix Requires | Task Says | Status |
|------|-----------|-----------------|-----------|--------|
| T1 | Utility | none | none | ✅ OK |
| T2 | React hooks | none | none | ✅ OK |
| T3 | React component | none | none | ✅ OK |
| T4 | SQL migration | none | none | ✅ OK |
| T5 | React component | none | none | ✅ OK |
| T6 | React component | none | none | ✅ OK |
| T7 | Layout modification | none | none | ✅ OK |
| T8 | Router modification | none | none | ✅ OK |
| T9 | Verification | none | none | ✅ OK |
