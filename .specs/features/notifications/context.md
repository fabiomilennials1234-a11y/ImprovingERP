# Notifications Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/notifications/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Sistema de notificacoes in-app com dropdown no header, badge de unread, mark as read individual e bulk, e Realtime updates.

---

## Implementation Decisions

### Tipos de notificacao

- SLA: card at-risk, card overdue
- Aprovacoes: approval pending, approved, rejected
- Card movido entre stages
- Captacao reminder (proximo da data agendada)

### Apresentacao

- Badge com contagem de unread no sino (header) — ja existe placeholder em app-layout.tsx
- Dropdown popover ao clicar no sino (nao pagina dedicada)
- Lista de notificacoes com scroll, mais recentes no topo
- Sem pagina /notifications separada

### Geracao server-side

- Supabase database triggers ou Edge Functions geram as notificacoes
- Frontend apenas consome (query + Realtime subscription)
- Triggers: on card stage change, on approval create/update, on SLA status change

### Mark as read

- Individual: clicar na notificacao marca como lida
- Bulk: botao "Marcar todas como lidas" no topo do dropdown

---

## Specific References

- Tabela notifications ja existe: id, user_id, type, title, body, data (jsonb), read_at, created_at
- RLS: select/update own notifications only
- Realtime ja configurado: `alter publication supabase_realtime add table public.notifications`
- NotificationBell placeholder em `src/layouts/app-layout.tsx` linha 73
- Design: Linear-style notification dropdown, dark-first

---

## Deferred Ideas

- Push notifications (browser/mobile)
- Email notifications
- Notification preferences (user configura quais tipos quer receber)
- Grouping de notificacoes semelhantes (ex: "3 cards ficaram at-risk")
