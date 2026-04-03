# Notifications Specification

## Problem Statement

Usuarios nao sabem quando algo muda no sistema sem checar manualmente cada pipeline. Cards ficam overdue sem ninguem perceber, aprovacoes pendentes passam dias esperando, e captacoes marcadas sao esquecidas. Falta um canal de comunicacao proativo e rastreavel dentro do app.

## Goals

- [ ] Usuarios recebem notificacoes in-app para eventos relevantes ao seu papel
- [ ] Unread count visivel no header sem navegar para outra pagina
- [ ] Notificacoes marcadas como lidas individual e em bulk
- [ ] Notificacoes geradas server-side para garantir consistencia

## Out of Scope

| Feature | Reason |
|---------|--------|
| Push notifications (browser) | v2 — requer service worker |
| Email notifications | v2 — requer integracao email |
| Preferences (escolher tipos) | v2 — todos recebem tudo por padrao |
| Pagina /notifications dedicada | Dropdown no header e suficiente pra v1 |
| Grouping de notificacoes | v2 — complexidade de agregacao |

---

## User Stories

### P1: Notification Bell com Unread Count - MVP

**User Story**: As a user, I want to see how many unread notifications I have so that I know when something needs my attention.

**Why P1**: Entry point para todo o sistema de notificacoes.

**Acceptance Criteria**:

1. WHEN user is authenticated THEN header SHALL show a bell icon
2. WHEN unread notifications exist THEN bell SHALL show a red dot with count (max "9+")
3. WHEN all notifications are read THEN bell SHALL show no badge
4. WHEN new notification arrives via Realtime THEN count SHALL update without page refresh
5. WHEN user clicks bell THEN system SHALL open notifications dropdown

**Independent Test**: Login, verify bell shows, create a notification in DB, see count appear without refresh.

---

### P1: Notifications Dropdown - MVP

**User Story**: As a user, I want to see my recent notifications in a dropdown so that I can quickly check what happened without leaving the current page.

**Why P1**: Core interaction — dropdown e o unico meio de consumir notificacoes em v1.

**Acceptance Criteria**:

1. WHEN user clicks bell THEN system SHALL open dropdown popover anchored to the bell
2. WHEN dropdown opens THEN system SHALL show up to 20 most recent notifications, newest first
3. WHEN notification renders THEN it SHALL show: icon by type, title, body (truncated), relative time ("2h atras")
4. WHEN notification is unread THEN it SHALL have a visual indicator (accent dot or different background)
5. WHEN dropdown has no notifications THEN system SHALL show empty state "Nenhuma notificacao"
6. WHEN user clicks outside dropdown THEN it SHALL close

**Independent Test**: Click bell, see list of notifications with proper formatting, unread items visually distinct.

---

### P1: Mark as Read - MVP

**User Story**: As a user, I want to mark notifications as read so that I can track what I've already seen.

**Why P1**: Sem mark-as-read, o badge nunca desaparece e perde utilidade.

**Acceptance Criteria**:

1. WHEN user clicks a notification in the dropdown THEN system SHALL mark it as read (set read_at)
2. WHEN notification is marked as read THEN its visual style SHALL change to muted
3. WHEN notification is marked as read THEN unread count SHALL decrement
4. WHEN user clicks "Marcar todas como lidas" THEN system SHALL update all unread notifications
5. WHEN all are marked read THEN badge SHALL disappear

**Independent Test**: Click a notification, verify it becomes muted and count decreases. Click "mark all", verify all become muted.

---

### P1: Database Triggers para Notificacoes - MVP

**User Story**: As a system, I want to automatically generate notifications when relevant events happen so that users are informed without manual intervention.

**Why P1**: Sem geracao automatica, o sistema nao tem notificacoes pra mostrar.

**Acceptance Criteria**:

1. WHEN a card's sla_status changes to 'at_risk' THEN system SHALL create notification for card assignee with type 'sla_at_risk'
2. WHEN a card's sla_status changes to 'overdue' THEN system SHALL create notification for card assignee AND admin users with type 'sla_overdue'
3. WHEN an approval is created (status 'pending') THEN system SHALL create notification for the approver with type 'approval_pending'
4. WHEN an approval is approved/rejected THEN system SHALL create notification for card assignee with type 'approval_approved' or 'approval_rejected'
5. WHEN a card moves to a new stage THEN system SHALL create notification for card assignee with type 'card_moved'
6. WHEN a captacao is scheduled within 24h THEN system SHALL create notification for filmmaker with type 'captacao_reminder'

**Independent Test**: Update a card's sla_status to 'overdue' directly in DB, verify notification appears for assignee.

---

### P2: Notification Type Icons and Styling

**User Story**: As a user, I want notifications to be visually distinguishable by type so that I can prioritize at a glance.

**Why P2**: Functionality works without icons, but they improve UX significantly.

**Acceptance Criteria**:

1. WHEN notification type is 'sla_at_risk' THEN icon SHALL be Clock in warning color
2. WHEN notification type is 'sla_overdue' THEN icon SHALL be AlertTriangle in danger color
3. WHEN notification type is 'approval_pending' THEN icon SHALL be CheckCircle in accent color
4. WHEN notification type is 'approval_approved' THEN icon SHALL be CheckCircle2 in success color
5. WHEN notification type is 'approval_rejected' THEN icon SHALL be XCircle in danger color
6. WHEN notification type is 'card_moved' THEN icon SHALL be ArrowRight in info color
7. WHEN notification type is 'captacao_reminder' THEN icon SHALL be Calendar in accent color

**Independent Test**: Create notifications of each type, verify correct icons and colors in dropdown.

---

## Edge Cases

- WHEN user has > 20 notifications THEN dropdown SHALL show only 20 most recent with scroll
- WHEN Realtime disconnects and reconnects THEN system SHALL refetch unread count
- WHEN notification references a deleted card THEN notification SHALL still render with available info from data jsonb
- WHEN admin user triggers action that generates self-notification THEN system SHALL NOT notify the actor themselves
- WHEN multiple SLA changes happen rapidly THEN triggers SHALL create separate notifications (no dedup in v1)

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| NTF-01 | P1: Bell + Unread Count | Specify | Pending |
| NTF-02 | P1: Dropdown | Specify | Pending |
| NTF-03 | P1: Mark as Read | Specify | Pending |
| NTF-04 | P1: Database Triggers | Specify | Pending |
| NTF-05 | P2: Type Icons/Styling | Specify | Pending |

**Coverage:** 5 total, 0 mapped to tasks, 5 unmapped

---

## Success Criteria

- [ ] Notificacao aparece no dropdown < 3 segundos apos o evento
- [ ] Unread count atualiza em real-time sem refresh
- [ ] Mark as read funciona individual e bulk
- [ ] Triggers geram notificacoes para todos os tipos definidos
- [ ] Zero errors no build gate
