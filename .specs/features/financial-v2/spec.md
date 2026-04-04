# Financial v2 Specification

## Problem Statement

O modulo financeiro atual mostra extrato por colaborador — nao serve pra controle financeiro da empresa. O admin precisa de visao consolidada de receitas (clientes), despesas fixas (recorrentes), e lancamentos pontuais pra entender o fluxo de caixa mensal.

## Goals

- [ ] Admin ve resumo financeiro mensal: receita vs despesa vs saldo
- [ ] Receita automatica dos clientes ativos com possibilidade de override
- [ ] Despesas fixas cadastradas uma vez e aplicadas todo mes
- [ ] Lancamentos pontuais (entrada/saida) com data e categoria
- [ ] Categorias predefinidas + customizaveis

## Out of Scope

| Feature | Reason |
|---------|--------|
| Graficos de evolucao | v2 |
| Export PDF/Excel | v2 |
| Previsao de caixa | v2 |
| DRE | v2 |
| Integracao bancaria | v2 |
| Extrato por colaborador | Removido — era o design errado |

---

## User Stories

### P1: Resumo Mensal - MVP

**User Story**: As an admin, I want to see monthly financial summaries so that I understand the company's cash flow.

**Why P1**: Core — sem resumo nao existe financeiro.

**Acceptance Criteria**:

1. WHEN admin navigates to /financial THEN system SHALL show list of months with: receita total, despesa total, saldo (receita - despesa)
2. WHEN saldo is positive THEN it SHALL show in success color
3. WHEN saldo is negative THEN it SHALL show in danger color
4. WHEN admin expands a month THEN system SHALL show breakdown: receitas (clientes), despesas fixas, lancamentos pontuais
5. WHEN no data exists THEN system SHALL show current month with zeros

**Independent Test**: Navigate to /financial, see current month summary, expand to see breakdown.

---

### P1: Receita de Clientes (Automatica) - MVP

**User Story**: As an admin, I want client revenue to automatically appear in monthly summaries based on their monthly_value.

**Why P1**: Principal fonte de receita.

**Acceptance Criteria**:

1. WHEN month is expanded THEN receitas section SHALL list each active client with their monthly_value
2. WHEN a client's monthly_value changes THEN future months SHALL reflect the new value
3. WHEN admin clicks "Ajustar" on a client's revenue for a specific month THEN system SHALL allow override value
4. WHEN override exists THEN it SHALL show the adjusted value with an indicator
5. WHEN total receita is calculated THEN it SHALL sum all client values (override when exists, monthly_value otherwise)

**Independent Test**: Create a client with R$ 2.500, see it in the monthly revenue breakdown.

---

### P1: Despesas Fixas - MVP

**User Story**: As an admin, I want to register recurring monthly expenses so they automatically appear every month.

**Why P1**: Despesas fixas sao a maioria dos gastos.

**Acceptance Criteria**:

1. WHEN admin clicks "Nova Despesa Fixa" THEN system SHALL show dialog with: nome, valor, categoria
2. WHEN expense is created THEN it SHALL appear in every month's despesas fixas section
3. WHEN admin deactivates a fixed expense THEN it SHALL stop appearing in future months but remain in past months
4. WHEN month is expanded THEN despesas fixas section SHALL list all active fixed expenses with name, category badge, and value

**Independent Test**: Create fixed expense "Aluguel — R$ 3.000", verify it appears in current month.

---

### P1: Lancamentos Pontuais - MVP

**User Story**: As an admin, I want to record one-time financial entries (income or expense) for specific dates.

**Why P1**: Captura tudo que nao e recorrente.

**Acceptance Criteria**:

1. WHEN admin clicks "Novo Lancamento" THEN system SHALL show dialog with: tipo (entrada/saida), descricao, valor, data, categoria
2. WHEN lancamento is created THEN it SHALL appear in the corresponding month's breakdown
3. WHEN lancamento is "entrada" THEN it SHALL add to receita and show in success color
4. WHEN lancamento is "saida" THEN it SHALL add to despesa and show in danger color
5. WHEN admin wants to delete a lancamento THEN system SHALL allow with confirmation

**Independent Test**: Create pontual "Compra de camera — R$ 5.000 — saida", verify it appears in the month.

---

### P1: Categorias - MVP

**User Story**: As an admin, I want to categorize expenses for better organization.

**Why P1**: Sem categorias, lancamentos ficam desestruturados.

**Acceptance Criteria**:

1. WHEN system initializes THEN it SHALL have predefined categories: Salarios, Software, Infraestrutura, Marketing, Equipamentos, Impostos, Outros
2. WHEN admin creates a fixed expense or pontual THEN category selector SHALL show all categories
3. WHEN admin clicks "Nova Categoria" in the selector THEN system SHALL allow creating a custom category inline
4. WHEN category is used by any record THEN it SHALL not be deletable

**Independent Test**: Create expense with category "Software", verify badge shows correctly.

---

## Edge Cases

- WHEN no clients are active THEN receita section shows "Nenhum cliente ativo" with R$ 0
- WHEN a client is created mid-month THEN pro-rata is NOT calculated (full monthly_value applies)
- WHEN all fixed expenses are deactivated THEN despesas fixas section shows "Nenhuma despesa fixa ativa"
- WHEN month has only pontuais and no fixas/clientes THEN summary still shows correct totals

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| FIN2-01 | P1: Resumo Mensal | Specify | Pending |
| FIN2-02 | P1: Receita Clientes | Specify | Pending |
| FIN2-03 | P1: Despesas Fixas | Specify | Pending |
| FIN2-04 | P1: Lancamentos Pontuais | Specify | Pending |
| FIN2-05 | P1: Categorias | Specify | Pending |

**Coverage:** 5 total, 0 mapped to tasks, 5 unmapped

---

## Success Criteria

- [ ] Admin entende fluxo de caixa mensal em < 5 segundos
- [ ] Receita de clientes aparece automaticamente
- [ ] Despesas fixas aplicam todo mes sem acao manual
- [ ] Lancamentos pontuais registrados com tipo + categoria
- [ ] Zero errors no build gate
