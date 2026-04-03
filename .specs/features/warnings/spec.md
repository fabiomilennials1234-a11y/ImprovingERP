# Warnings Specification

## Problem Statement

Advertencias sao gerenciadas por mensagem informal, sem rastreabilidade nem comprovacao de recebimento. O admin nao tem visao de quantas advertencias cada colaborador acumulou, e o colaborador nao tem registro formal das suas advertencias.

## Goals

- [ ] Admin emite advertencias com justificativa direto do perfil do colaborador
- [ ] Nivel auto-incrementa (1a→2a→3a) baseado no historico
- [ ] Colaborador recebe notificacao e confirma recebimento
- [ ] Pagina /warnings mostra historico de advertencias para o colaborador
- [ ] Badge no header mostra advertencias pendentes de confirmacao

## Out of Scope

| Feature | Reason |
|---------|--------|
| Pagina admin dedicada /warnings | Admin emite do perfil do colaborador |
| Contestacao/recurso | v2 — workflow complexo |
| Bloqueio de acoes na 3a | Apenas visual em v1 |
| Expiracao de advertencias | v2 |
| Penalidade financeira automatica | Feature Financial separada |

---

## User Stories

### P1: Emitir Advertencia - MVP

**User Story**: As an admin, I want to issue a warning to a team member with a justification so that there's a formal record.

**Why P1**: Core da feature — sem emissao, nao existe advertencia.

**Acceptance Criteria**:

1. WHEN admin views a collaborator's profile/card THEN system SHALL show "Emitir Advertencia" button with current warning count
2. WHEN admin clicks the button THEN system SHALL open dialog with: collaborator name (read-only), level (auto-calculated as next: 1a→2a→3a), justification textarea (required)
3. WHEN admin submits THEN system SHALL create warning record with issued_by = admin's user_id
4. WHEN warning is created THEN system SHALL generate notification for the collaborator
5. WHEN collaborator already has 3 warnings THEN system SHALL disable the button with "Limite atingido"
6. WHEN justification is empty THEN system SHALL prevent submission

**Independent Test**: Open collaborator profile, click "Emitir Advertencia", fill justification, submit, verify record created.

---

### P1: Warnings Page (Colaborador) - MVP

**User Story**: As a team member, I want to see my warning history so that I have a formal record.

**Why P1**: Colaborador precisa acessar suas advertencias para transparencia.

**Acceptance Criteria**:

1. WHEN collaborator navigates to /warnings THEN system SHALL show list of own warnings ordered by created_at desc
2. WHEN warning renders THEN it SHALL show: level badge (1a/2a/3a), justification text, issued date, issued by (admin name), acknowledgement status
3. WHEN warning is not acknowledged THEN it SHALL show "Li e estou ciente" button
4. WHEN warning is acknowledged THEN it SHALL show acknowledged date in muted text
5. WHEN collaborator has no warnings THEN system SHALL show empty state "Nenhuma advertencia"

**Independent Test**: Login as collaborator, navigate to /warnings, see warning list with correct levels and dates.

---

### P1: Acuse de Recebimento - MVP

**User Story**: As a team member, I want to acknowledge a warning so that the admin knows I've read it.

**Why P1**: Sem confirmacao, admin nao sabe se colaborador leu.

**Acceptance Criteria**:

1. WHEN collaborator clicks "Li e estou ciente" THEN system SHALL set acknowledged_at = now()
2. WHEN acknowledged THEN button SHALL disappear and show acknowledged date
3. WHEN acknowledged THEN badge count in header SHALL decrement
4. WHEN acknowledgement fails THEN system SHALL show error toast

**Independent Test**: Click acknowledge button, verify date appears, verify badge decreases.

---

### P1: Warning Badge no Header - MVP

**User Story**: As a team member, I want to see a badge when I have unacknowledged warnings so that I know action is needed.

**Why P1**: Sem badge, colaborador nao sabe que tem advertencia pendente.

**Acceptance Criteria**:

1. WHEN collaborator has unacknowledged warnings THEN header SHALL show danger-colored badge with count
2. WHEN all warnings are acknowledged THEN badge SHALL disappear
3. WHEN admin views header THEN badge SHALL NOT show (admins don't receive warnings)
4. WHEN new warning is issued THEN badge SHALL update via existing notification system

**Independent Test**: Login as collaborator with pending warning, verify badge shows count.

---

### P2: Admin Warning Overview

**User Story**: As an admin, I want to see each collaborator's warning count so that I can track disciplinary history.

**Why P2**: Admin can check individual profiles; overview is convenience.

**Acceptance Criteria**:

1. WHEN admin views collaborator list/profile THEN system SHALL show warning count badge (0/1/2/3)
2. WHEN count is 3 THEN badge SHALL use danger color
3. WHEN count is 1-2 THEN badge SHALL use warning color
4. WHEN count is 0 THEN no badge shown

**Independent Test**: View collaborator profiles as admin, verify warning counts match DB.

---

## Edge Cases

- WHEN admin tries to warn themselves THEN system SHALL prevent with error
- WHEN admin issues warning to inactive user THEN system SHALL allow (historical record)
- WHEN collaborator role is 'cliente' THEN warnings feature SHALL not apply (no badge, no /warnings access)
- WHEN multiple admins issue warnings simultaneously THEN each creates independent record (no dedup)

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| WRN-01 | P1: Emitir Advertencia | Specify | Pending |
| WRN-02 | P1: Warnings Page | Specify | Pending |
| WRN-03 | P1: Acuse de Recebimento | Specify | Pending |
| WRN-04 | P1: Warning Badge | Specify | Pending |
| WRN-05 | P2: Admin Overview | Specify | Pending |

**Coverage:** 5 total, 0 mapped to tasks, 5 unmapped

---

## Success Criteria

- [ ] Admin emite advertencia em < 30 segundos
- [ ] Colaborador ve e confirma advertencia
- [ ] Badge reflete estado real de advertencias pendentes
- [ ] Nivel auto-calcula corretamente
- [ ] Zero errors no build gate
