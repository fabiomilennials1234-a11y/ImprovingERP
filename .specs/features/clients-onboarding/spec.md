# Clients + Onboarding Specification

## Problem Statement

Antes de qualquer video entrar no pipeline de producao, o cliente precisa ser cadastrado e passar por um onboarding estruturado (reuniao + documento). Sem esse gate, cards entram no pipeline sem contexto, causando retrabalho e comunicacao descoordenada. O admin precisa de uma tela unica para gerenciar clientes e acompanhar o status de onboarding.

## Goals

- [ ] Admin consegue cadastrar, visualizar e gerenciar clientes em uma tela dedicada
- [ ] Onboarding tem checklist obrigatorio (reuniao + documento) antes de ativar no pipeline
- [ ] Ativacao cria automaticamente project + kanban card no backlog do redator
- [ ] Clientes ativos vs pendentes sao visualmente distintos

## Out of Scope

| Feature | Reason |
|---------|--------|
| Edicao/exclusao de cliente | v2 — admin flow simplificado para v1 |
| Upload de documento (Storage) | v1 usa URL externa (Google Docs) |
| Associacao cliente-usuario (conta de acesso) | Client Portal feature separada |
| Busca/filtro de clientes | v2 — lista curta em v1 |
| Paginacao | v2 — volume baixo em v1 |

---

## User Stories

### P1: Cadastrar Novo Cliente - MVP

**User Story**: As an admin, I want to register a new client with name and email so that they enter the onboarding funnel.

**Why P1**: Sem cadastro, nenhum projeto pode ser criado.

**Acceptance Criteria**:

1. WHEN admin clicks "Novo Cliente" THEN system SHALL open a modal with name (required) and email (optional) fields
2. WHEN admin submits valid form THEN system SHALL create client in database and show success toast
3. WHEN client is created THEN system SHALL display it in "Onboarding Pendente" section
4. WHEN name is empty THEN system SHALL disable submit button
5. WHEN submission fails THEN system SHALL show error toast without closing modal

**Independent Test**: Open /clients, click "Novo Cliente", fill name, submit, see new card appear in pending section.

---

### P1: Checklist de Onboarding - MVP

**User Story**: As an admin, I want to track onboarding progress (meeting done + document URL) so that I know when a client is ready for pipeline activation.

**Why P1**: Gate critico — sem onboarding, producao comeca sem contexto.

**Acceptance Criteria**:

1. WHEN admin expands a pending client card THEN system SHALL show onboarding checklist with meeting toggle and document URL input
2. WHEN admin toggles "Reuniao" checkbox THEN system SHALL update `onboarding_meeting_done` in database
3. WHEN admin enters a URL and clicks "Salvar" THEN system SHALL update `onboarding_doc_url` and show success toast
4. WHEN both meeting and document are complete THEN system SHALL enable "Ativar no Pipeline" button
5. WHEN either item is incomplete THEN system SHALL disable activation button with helper text
6. WHEN saved doc URL exists THEN system SHALL show external link icon to open it

**Independent Test**: Expand a pending client, toggle meeting, save doc URL, see activation button become enabled.

---

### P1: Ativar Cliente no Pipeline - MVP

**User Story**: As an admin, I want to activate a fully onboarded client so that a project and kanban card are automatically created in the redator pipeline.

**Why P1**: Bridge entre gestao de clientes e pipeline de producao.

**Acceptance Criteria**:

1. WHEN admin clicks "Ativar no Pipeline" for a fully onboarded client THEN system SHALL create a project (`title: "{name} — Ciclo 1"`, status: active, cycle: 1)
2. WHEN project is created THEN system SHALL also create a kanban card in redator/backlog with `stage_entered_at` set
3. WHEN activation succeeds THEN system SHALL show success toast and move client to "Ativos no Pipeline" section
4. WHEN activation fails THEN system SHALL show error toast and keep client in pending section
5. WHEN activation is in progress THEN system SHALL show loading spinner on button

**Independent Test**: Complete onboarding for a client, click activate, navigate to /pipeline/redator, see new card in backlog.

---

### P1: Visualizar Clientes por Status - MVP

**User Story**: As an admin, I want to see clients grouped by status (pending onboarding vs active in pipeline) so that I can prioritize onboarding.

**Why P1**: Visibilidade imediata do funil de clientes.

**Acceptance Criteria**:

1. WHEN admin navigates to /clients THEN system SHALL show two sections: "Onboarding Pendente" and "Ativos no Pipeline"
2. WHEN there are pending clients THEN system SHALL show count badge in warning color
3. WHEN there are active clients THEN system SHALL show count badge in success color with "No pipeline" tag
4. WHEN there are no clients THEN system SHALL show empty state with icon and "Nenhum cliente cadastrado" message
5. WHEN page is loading THEN system SHALL show centered spinner

**Independent Test**: Navigate to /clients with mixed data, see correct grouping and counts.

---

### P2: Onboarding Badges no Card Colapsado

**User Story**: As an admin, I want to see onboarding progress at a glance without expanding the card so that I can quickly identify who needs attention.

**Why P2**: Convenience — expandir funciona, badges sao polish.

**Acceptance Criteria**:

1. WHEN client is pending THEN card SHALL show "Reuniao" and "Documento" badges
2. WHEN a checklist item is done THEN its badge SHALL show green check icon
3. WHEN a checklist item is pending THEN its badge SHALL show gray circle icon

**Independent Test**: View collapsed pending client cards, verify badge colors match onboarding status.

---

## Edge Cases

- WHEN admin creates client with duplicate email THEN system SHALL show database error toast (Supabase unique constraint)
- WHEN Supabase is unreachable during activation THEN system SHALL show error toast without partial data
- WHEN all clients are active (none pending) THEN system SHALL hide "Onboarding Pendente" section header
- WHEN all clients are pending (none active) THEN system SHALL hide "Ativos no Pipeline" section header

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| CLI-01 | P1: Cadastrar Novo Cliente | Implementing | Implemented |
| CLI-02 | P1: Checklist de Onboarding | Implementing | Implemented |
| CLI-03 | P1: Ativar no Pipeline | Implementing | Implemented |
| CLI-04 | P1: Visualizar por Status | Implementing | Implemented |
| CLI-05 | P2: Onboarding Badges | Implementing | Implemented |

**Coverage:** 5 total, 5 implemented, 0 unmapped

---

## Implementation Status

**All user stories are implemented.** Code exists in:
- `src/features/clients/clients-page.tsx` (untracked)
- `src/features/clients/components/client-card.tsx` (untracked)
- `src/features/clients/components/create-client-dialog.tsx` (untracked)
- `src/features/clients/components/onboarding-panel.tsx` (untracked)
- `src/features/clients/hooks.ts` (untracked)

**Remaining work:**
1. Commit the untracked client files
2. Commit the modified auth/supabase files (separate concern)
3. Verify the full flow works end-to-end (build + typecheck)

---

## Success Criteria

- [ ] Admin pode cadastrar cliente, completar onboarding e ativar no pipeline em < 1 minuto
- [ ] Card aparece no Kanban do Redator apos ativacao
- [ ] Zero crashes em cenarios de erro (network failure, validation)
- [ ] All code committed and passing build gate
