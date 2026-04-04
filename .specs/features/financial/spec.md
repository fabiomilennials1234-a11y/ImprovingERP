# Financial Specification

## Problem Statement

Colaboradores nao tem visibilidade sobre seu extrato financeiro mensal. Base, bonus e penalidades sao comunicados informalmente. O admin gerencia valores em planilha sem controle centralizado.

## Goals

- [ ] Colaborador consulta extrato mensal com detalhamento de base, bonus e penalidades
- [ ] Admin cria e edita registros financeiros para qualquer colaborador
- [ ] net_total calcula automaticamente (trigger existente)
- [ ] Historico mensal com expand/collapse

## Out of Scope

| Feature | Reason |
|---------|--------|
| Export PDF/Excel | v2 |
| Graficos de evolucao | v2 |
| Integracao com pagamento | v2 |
| Bonus automatico por performance | v2 |
| Recibos assinados | v2 |

---

## User Stories

### P1: Extrato Mensal (Colaborador) - MVP

**User Story**: As a team member, I want to see my monthly financial statement so that I know my compensation breakdown.

**Why P1**: Transparencia financeira e essencial.

**Acceptance Criteria**:

1. WHEN collaborator navigates to /financial THEN system SHALL show list of months with financial records, newest first
2. WHEN month is collapsed THEN it SHALL show: month/year, net_total, payment status (pago/pendente)
3. WHEN collaborator expands a month THEN it SHALL show: base_value, list of bonuses (description + value), list of penalties (description + value), net_total, payment_date
4. WHEN net_total is positive THEN value SHALL show in success color
5. WHEN no records exist THEN system SHALL show empty state "Nenhum registro financeiro"

**Independent Test**: Login as collaborator, navigate to /financial, expand a month, verify breakdown.

---

### P1: Gerenciar Registros (Admin) - MVP

**User Story**: As an admin, I want to create and edit financial records for team members so that compensation is tracked.

**Why P1**: Sem gestao, nao ha dados pra mostrar.

**Acceptance Criteria**:

1. WHEN admin navigates to /financial THEN system SHALL show collaborator selector + records
2. WHEN admin selects collaborator THEN system SHALL show their financial records
3. WHEN admin clicks "Novo Registro" THEN system SHALL show dialog with: month picker, base_value input, bonus list (add/remove items with description + value), penalties list (same), payment_date (optional)
4. WHEN admin submits THEN system SHALL create record (net_total auto-calculated by trigger)
5. WHEN admin clicks "Editar" on existing record THEN system SHALL open pre-filled dialog
6. WHEN admin edits and submits THEN system SHALL update record
7. WHEN month already has a record for that user THEN system SHALL prevent duplicate (unique constraint)

**Independent Test**: Login as admin, select collaborator, create record with base + bonus, verify net_total correct.

---

### P2: Payment Status

**User Story**: As an admin, I want to mark records as paid so that payment is tracked.

**Why P2**: Tracking — records work without payment status.

**Acceptance Criteria**:

1. WHEN admin views a record without payment_date THEN it SHALL show "Pendente" badge in warning color
2. WHEN admin clicks "Marcar como pago" THEN system SHALL set payment_date = today
3. WHEN payment_date is set THEN it SHALL show "Pago em {date}" badge in success color

**Independent Test**: Mark a record as paid, verify badge changes.

---

## Edge Cases

- WHEN admin creates record for month that already exists THEN system SHALL show database error (unique constraint)
- WHEN bonuses/penalties array is empty THEN section SHALL show "Nenhum" in muted text
- WHEN base_value is 0 THEN system SHALL allow (valid for months with only bonus/penalties)
- WHEN net_total is negative (more penalties than base+bonus) THEN system SHALL show in danger color

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| FIN-01 | P1: Extrato Mensal | Specify | Pending |
| FIN-02 | P1: Gerenciar Registros | Specify | Pending |
| FIN-03 | P2: Payment Status | Specify | Pending |

**Coverage:** 3 total, 0 mapped to tasks, 3 unmapped

---

## Success Criteria

- [ ] Colaborador ve extrato detalhado por mes
- [ ] Admin cria/edita registros com bonus e penalidades
- [ ] net_total calcula automaticamente via trigger
- [ ] Zero errors no build gate
