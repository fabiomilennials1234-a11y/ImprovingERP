# Financial v2 Context

**Gathered:** 2026-04-04
**Spec:** `.specs/features/financial-v2/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Controle financeiro da empresa na rota `/financial`. Receitas de clientes (automatico + override), despesas fixas recorrentes, lancamentos pontuais (entrada/saida), resumo mensal com expand.

---

## Implementation Decisions

### Receitas de clientes
- Puxa automaticamente dos clientes ativos (`monthly_value` da tabela clients)
- Admin pode sobrescrever o valor pra um mes especifico (override)
- Ex: cliente paga R$ 2.500/mes mas num mes teve desconto, admin ajusta pra R$ 2.000

### Despesas fixas (recorrentes)
- Admin cadastra uma vez (nome + valor + categoria)
- Aparece automaticamente todo mes no resumo
- Pode ser desativada mas nao deletada (historico)

### Lancamentos pontuais
- Tipo unico com flag: entrada ou saida
- Campos: descricao, valor, data, tipo (entrada/saida), categoria
- Ex entrada pontual: "Venda de equipamento usado — R$ 500"
- Ex saida pontual: "Compra de microfone — R$ 1.200"

### Visualizacao
- Resumo mensal: receita total vs despesa total vs saldo
- Expand por mes pra ver detalhes (clientes, fixas, pontuais)
- Meses ordenados do mais recente pro mais antigo

### Categorias
- Categorias predefinidas: Salarios, Software, Infraestrutura, Marketing, Equipamentos, Impostos, Outros
- Admin pode criar categorias customizadas
- Categorias usadas tanto em despesas fixas quanto em pontuais

---

## Specific References

- Tabela `financial_records` existente: sera substituida por novas tabelas
- `clients.monthly_value` ja existe — fonte de receita automatica
- Rota /financial ja existe com FinancialPage (sera reescrita)
- Hooks existentes em `src/features/financial/` serao substituidos

---

## Deferred Ideas

- Graficos de evolucao mensal
- Export PDF/Excel
- Previsao de fluxo de caixa
- Integracao bancaria
- DRE automatico
