# Roadmap

**Current Milestone:** All milestones complete
**Status:** Complete

---

## M1 — Core Production Flow

**Goal:** Fluxo completo de producao funcionando end-to-end: criar cliente, gerar cards, arrastar pelo pipeline, aprovar, transicionar entre pipelines.
**Target:** Fluxo Redator -> Filmmaker -> Editor operacional com dados reais.

### Features

**Auth (login + roles + guards)** - COMPLETE

- Login com email/password via Supabase Auth
- Fetch de perfil com role da tabela users
- RequireAuth guard por role no router
- Zustand store para sessao

**Kanban Pipelines (redator, filmmaker, editor)** - COMPLETE

- Config-driven pipeline architecture
- Drag-and-drop com dnd-kit
- SLA tracking com barra visual e calculos puros
- Aprovacoes inline (gestor + cliente)
- Auto-transicao entre pipelines
- Realtime via Supabase subscriptions
- CardDetailSheet com tabs (detalhes, aprovacoes, atividade, justificativas)
- CreateCardDialog para admin

**Clients + Onboarding** - IN PROGRESS

- CRUD de clientes
- Card de cliente com status de onboarding
- Dialog de criacao de cliente
- Painel de onboarding (meeting + doc)
- Ativacao de pipeline a partir do cliente

**Dashboard Admin** - COMPLETE

- 4 KPI stat cards (total, SLA ok, at-risk, overdue)
- Throughput + SLA compliance metrics with period selector (7d/30d/90d)
- Pipeline breakdown bars (horizontal stacked, SLA-colored)
- Urgent cards list with CardDetailSheet drill-down
- Realtime updates via Supabase subscription

---

## M2 — Operations + Communication

**Goal:** Agenda, notificacoes e advertencias operacionais para o time funcionar no dia-a-dia.

### Features

**Agenda (Filmmaker Calendar)** - COMPLETE

- Calendario mes/semana/dia com FullCalendar (dark theme custom)
- Captacoes como eventos com status colors e custom rendering
- Agendamento a partir do card no pipeline (marcando_captacao → captacao_marcada)
- Reagendamento com justificativa obrigatoria e limite MAX_RESCHEDULES (2)
- Admin ve todas as captacoes com filtro por filmmaker
- CaptacaoPopover com detalhes e RescheduleDialog

**Notifications** - COMPLETE

- NotificationBell com unread badge + Radix Popover dropdown
- 7 tipos: SLA at-risk/overdue, approval pending/approved/rejected, card moved, captacao reminder
- Mark as read individual + bulk "Marcar todas como lidas"
- Realtime via Supabase subscription (live unread count)
- Database triggers para geracao automatica server-side
- Type-specific icons e colors

**Warnings (Advertencias)** - COMPLETE

- Admin emite advertencias do perfil do colaborador com auto-level (1a→2a→3a)
- Colaborador ve historico em /warnings e confirma recebimento
- WarningBadge no header com contagem de pendentes (staff only)
- IssueWarningDialog com nivel auto-calculado e limite de 3
- Notificacao automatica ao colaborador

---

## M3 — Stakeholder Access

**Goal:** Clientes e colaboradores acessam informacoes relevantes de forma autonoma.

### Features

**Client Portal** - COMPLETE

- Aprovacoes pendentes com approve/reject inline
- Auto-transition apos aprovacao do cliente
- FeedbackDialog com StarRating (1-5) + texto
- Historico de aprovacoes e feedbacks passados

**Financial Panel** - COMPLETE

- Colaborador ve extrato mensal com expand/collapse (base, bonus, penalidades, net)
- Admin cria/edita registros com listas dinamicas de bonus/penalidades
- net_total auto-calculado via trigger no DB
- Mark as paid com data de pagamento
- CollaboratorSelector para admin filtrar por colaborador

---

## Future Considerations

- Integracao Google Drive (upload automatico de assets)
- Integracao Slack/WhatsApp (notificacoes externas)
- Relatorios PDF/Excel exportaveis
- Multi-tenancy para multiplas produtoras
- Mobile app nativo
- Dashboard de clientes com analytics avancados
- Template de projetos recorrentes (auto-criacao de cards)
