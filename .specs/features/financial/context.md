# Financial Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/financial/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Painel financeiro em /financial com extrato mensal do colaborador e gestao de registros pelo admin.

---

## Implementation Decisions

### Acesso

- Colaborador ve apenas o proprio extrato
- Admin ve e gerencia registros de todos os colaboradores

### Edicao

- Admin edita base + bonus + penalidades
- net_total calcula automaticamente via trigger existente (calc_financial_net_total)
- Colaborador nao edita nada (read-only)

### Historico

- Lista de meses com expand/collapse por mes
- Cada mes mostra: base, lista de bonus, lista de penalidades, net total, data de pagamento

---

## Specific References

- Tabela financial_records: user_id, month, base_value, bonuses (jsonb), penalties (jsonb), net_total, payment_date
- BonusItem: { description, value }, PenaltyItem: { description, value }
- Trigger calc_financial_net_total ja existe — calcula net_total automaticamente
- RLS: admin full access, user select own
- Rota /financial ja existe como PageShell

---

## Deferred Ideas

- Export PDF/Excel do extrato
- Graficos de evolucao salarial
- Integracao com sistema de pagamento
- Bonus automatico baseado em performance (SLA compliance)
