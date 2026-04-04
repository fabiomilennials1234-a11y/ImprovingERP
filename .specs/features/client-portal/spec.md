# Client Portal Specification

## Problem Statement

Clientes nao tem visibilidade sobre o que precisa da atencao deles. Aprovacoes pendentes ficam paradas porque o cliente nao sabe que existem, e nao ha canal estruturado para feedback formal apos entrega. O admin precisa cobrar manualmente por WhatsApp.

## Goals

- [ ] Cliente ve aprovacoes pendentes e age diretamente pelo portal
- [ ] Aprovacao/rejeicao reutiliza fluxo existente (card avanca ou volta)
- [ ] Cliente submete feedback estruturado (rating + texto) apos entregas
- [ ] Historico de aprovacoes e feedbacks disponivel para consulta

## Out of Scope

| Feature | Reason |
|---------|--------|
| Status geral dos projetos | Cliente so ve o que precisa aprovar |
| Upload de audio no feedback | v2 — Storage integration |
| Chat com time | v2 |
| Download de assets | v2 |
| Timeline do projeto | v2 |

---

## User Stories

### P1: Aprovacoes Pendentes - MVP

**User Story**: As a client, I want to see what needs my approval so that I can unblock production.

**Why P1**: Core da feature — cliente precisa aprovar pra producao andar.

**Acceptance Criteria**:

1. WHEN client navigates to /portal THEN system SHALL show list of cards with pending client approvals
2. WHEN pending approval exists THEN it SHALL show: project title, client name, pipeline badge, stage label, time waiting
3. WHEN client clicks "Aprovar" THEN system SHALL approve the card and move it to next stage (or trigger auto-transition)
4. WHEN client clicks "Rejeitar" THEN system SHALL show mandatory feedback textarea
5. WHEN rejection is submitted THEN system SHALL reject and move card to ajustes stage
6. WHEN no pending approvals exist THEN system SHALL show success-colored empty state "Nenhuma aprovacao pendente"
7. WHEN approval/rejection succeeds THEN system SHALL show success toast and remove card from list

**Independent Test**: Login as cliente, see pending approvals, approve one, verify it disappears from list.

---

### P1: Submeter Feedback - MVP

**User Story**: As a client, I want to give structured feedback after a project is delivered so that the team knows how I feel about the work.

**Why P1**: Feedback fecha o loop de qualidade.

**Acceptance Criteria**:

1. WHEN client views portal THEN system SHALL show "Dar Feedback" section for projects that are completed (have completed cards in editor pipeline terminal stage)
2. WHEN client clicks "Dar Feedback" THEN system SHALL show dialog with: project title (read-only), rating (1-5 stars), text (optional)
3. WHEN client submits feedback THEN system SHALL create feedback record linked to project and client
4. WHEN feedback is submitted THEN system SHALL show success toast
5. WHEN client already gave feedback for a project THEN system SHALL hide the feedback button for that project

**Independent Test**: Login as cliente, submit feedback with 4 stars, verify it appears in history.

---

### P2: Historico de Aprovacoes

**User Story**: As a client, I want to see my past approvals so that I have a record of what I approved/rejected.

**Why P2**: Historico — nao bloqueia fluxo, e consulta.

**Acceptance Criteria**:

1. WHEN client views portal THEN system SHALL show "Historico" section with past approvals
2. WHEN approval was approved THEN it SHALL show success badge + date
3. WHEN approval was rejected THEN it SHALL show danger badge + feedback text + date
4. WHEN no history THEN section SHALL be hidden

**Independent Test**: Login as cliente, verify past approvals show with correct status.

---

### P2: Historico de Feedbacks

**User Story**: As a client, I want to see feedbacks I've already submitted.

**Why P2**: Reference — nao bloqueia.

**Acceptance Criteria**:

1. WHEN client views portal THEN system SHALL show "Meus Feedbacks" section
2. WHEN feedback renders THEN it SHALL show: project title, rating stars, text, date
3. WHEN no feedbacks THEN section SHALL be hidden

**Independent Test**: Login as cliente, verify submitted feedbacks show correctly.

---

## Edge Cases

- WHEN client has no projects THEN portal SHALL show global empty state
- WHEN approval is acted on by admin (not client) THEN it SHALL disappear from client's pending list
- WHEN client submits rating without text THEN system SHALL allow (text is optional)
- WHEN client gives rating of 1 THEN no special behavior (just records it)

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| PRT-01 | P1: Aprovacoes Pendentes | Specify | Pending |
| PRT-02 | P1: Submeter Feedback | Specify | Pending |
| PRT-03 | P2: Historico Aprovacoes | Specify | Pending |
| PRT-04 | P2: Historico Feedbacks | Specify | Pending |

**Coverage:** 4 total, 0 mapped to tasks, 4 unmapped

---

## Success Criteria

- [ ] Cliente aprova/rejeita em < 30 segundos
- [ ] Card avanca automaticamente apos aprovacao
- [ ] Feedback submetido com rating e texto
- [ ] Zero errors no build gate
