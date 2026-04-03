# Dashboard Admin Context

**Gathered:** 2026-04-03
**Spec:** `.specs/features/dashboard-admin/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Dashboard admin na rota `/` com visao geral de producao: metricas, breakdown por pipeline, e lista de cards urgentes.

---

## Implementation Decisions

### Metricas principais

- SLA breakdown completo: cards ok / at risk / overdue com contagens
- Throughput: cards completados no periodo selecionado
- SLA compliance %: ratio de cards entregues dentro do SLA
- Total ativo: cards atualmente em pipeline

### Layout

- Stats cards no topo (4 KPIs)
- Pipeline breakdown: barras horizontais mostrando distribuicao de cards por stage em cada pipeline
- Lista de urgentes: cards at-risk e overdue com detalhes

### Periodo de tempo

- Selector de periodo: 7d / 30d / 90d
- Afeta throughput e compliance % (SLA breakdown e urgentes sao sempre real-time)

### Drill-down

- Clicar em card at-risk/overdue abre CardDetailSheet (side panel) inline no dashboard
- Reutiliza o mesmo componente ja existente nos pipelines

---

## Specific References

- Design Linear/Stripe-inspired: stats cards limpos, tipografia editorial, dark-first
- Pipeline breakdown como barras horizontais (nao pie charts)
- CardDetailSheet ja existe em `src/features/pipelines/shared/components/card-detail-sheet.tsx`

---

## Deferred Ideas

- Graficos de tendencia (throughput ao longo do tempo)
- Comparativo entre periodos
- Export de metricas
- Dashboard por colaborador individual
