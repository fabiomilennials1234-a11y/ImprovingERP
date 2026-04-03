# Improving

**Vision:** ERP de produção de conteudo em video recorrente que orquestra o fluxo completo de trabalho -- do roteiro ao video entregue -- com pipelines Kanban sequenciais, SLA automatico, aprovacoes multi-nivel, e visibilidade total para gestores e clientes.

**For:** Produtoras de conteudo recorrente (equipes de redator, filmmaker, editor) e seus clientes.

**Solves:** Falta de visibilidade, controle e automacao no fluxo de producao de videos recorrentes. Hoje gerenciado por planilhas/WhatsApp, causando atrasos, retrabalho e falta de rastreabilidade.

## Goals

- Fluxo de producao rastreavel end-to-end com SLA por etapa e alertas automaticos
- Zero fricao para aprovacoes (gestor + cliente) com feedback estruturado
- Autonomia para cada papel (redator, filmmaker, editor) ver apenas o que precisa
- Portal do cliente com visibilidade de status sem depender de mensagens
- Metricas de performance para gestao (throughput, SLA compliance, gargalos)

## Tech Stack

**Core:**
- React 19 + TypeScript strict + Vite 8
- Supabase (Auth, Postgres, Realtime, Storage, Edge Functions)
- Tailwind CSS v4 + Radix UI + shadcn/ui style

**Key dependencies:** TanStack Query v5, TanStack Router, dnd-kit, Zustand, FullCalendar, Zod

## Scope

**v1 includes:**

- Autenticacao com email/password + roles (admin, redator, filmmaker, editor, cliente)
- 3 pipelines Kanban sequenciais (Redator -> Filmmaker -> Editor) com DnD
- SLA tracking por etapa com indicadores visuais
- Aprovacoes multi-nivel (gestor + cliente) com feedback
- Auto-transicao entre pipelines ao aprovar etapa terminal
- Gestao de clientes + onboarding
- Agenda de captacoes (calendario do filmmaker)
- Dashboard admin com metricas de producao
- Portal do cliente (read-only, status dos projetos)
- Sistema de notificacoes in-app
- Sistema de advertencias (warnings)
- Painel financeiro dos colaboradores

**Explicitly out of scope:**

- Mobile app (SPA responsiva serve v1)
- Integracao com ferramentas externas (Google Drive, Slack, etc.)
- Multi-tenancy (v1 single-tenant)
- Video hosting/streaming (apenas links externos)
- Chat/messaging interno
- Relatorios exportaveis (PDF, Excel)

## Constraints

- SPA-only (no SSR) -- Supabase handles backend
- Dark-first design system -- nao existe modo light
- Portugues brasileiro para toda UI
- RLS obrigatorio em todas as tabelas
