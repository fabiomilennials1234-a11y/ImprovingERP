# Dashboard Admin Specification

## Problem Statement

O admin nao tem visao consolidada da producao. Para entender o estado atual precisa abrir cada pipeline individualmente e fazer contagem mental. Nao existe forma rapida de identificar gargalos, cards atrasados, ou medir performance da equipe ao longo do tempo.

## Goals

- [ ] Admin ve estado de toda a producao em uma unica tela em < 5 segundos
- [ ] Cards at-risk e overdue sao imediatamente visiveis sem navegar para pipelines
- [ ] Metricas de throughput e SLA compliance permitem avaliar performance por periodo

## Out of Scope

| Feature | Reason |
|---------|--------|
| Graficos de tendencia | v2 — requer historico de snapshots |
| Dashboard por colaborador | v2 — feature de performance review |
| Comparativo entre periodos | v2 — depende de graficos de tendencia |
| Export de metricas (PDF/CSV) | Roadmap future considerations |
| Notificacoes a partir do dashboard | Feature de Notifications separada |

---

## User Stories

### P1: KPI Stats Cards - MVP

**User Story**: As an admin, I want to see key production metrics at a glance so that I understand the overall health of the operation.

**Why P1**: Sem metricas, o dashboard nao tem razao de existir.

**Acceptance Criteria**:

1. WHEN admin navigates to `/` THEN system SHALL display 4 stat cards: Total Ativo, SLA OK, SLA At Risk, SLA Overdue
2. WHEN stat cards render THEN each SHALL show count and percentage relative to total
3. WHEN SLA at-risk count > 0 THEN its card SHALL use warning color styling
4. WHEN SLA overdue count > 0 THEN its card SHALL use danger color styling
5. WHEN no cards exist in any pipeline THEN stats SHALL show 0 with appropriate empty messaging

**Independent Test**: Navigate to `/`, verify 4 stat cards with correct counts matching sum across all 3 pipelines.

---

### P1: Pipeline Breakdown - MVP

**User Story**: As an admin, I want to see how cards are distributed across stages in each pipeline so that I can identify bottlenecks.

**Why P1**: Core value — identifying where cards accumulate reveals operational bottlenecks.

**Acceptance Criteria**:

1. WHEN dashboard loads THEN system SHALL show one horizontal bar per pipeline (Redator, Filmmaker, Editor)
2. WHEN a pipeline has cards THEN bar SHALL show segments proportional to card count per stage, colored by SLA status
3. WHEN admin hovers a segment THEN system SHALL show tooltip with stage name and card count
4. WHEN a pipeline has zero cards THEN system SHALL show empty bar with "Nenhum card" label
5. WHEN cards exist in multiple stages THEN segments SHALL be ordered left-to-right matching pipeline stage order

**Independent Test**: With cards spread across stages, verify bars show correct proportions and tooltips.

---

### P1: Urgent Cards List - MVP

**User Story**: As an admin, I want to see all at-risk and overdue cards in one list so that I can take action on urgent items without switching pipelines.

**Why P1**: Actionable — admin needs to intervene on delayed cards daily.

**Acceptance Criteria**:

1. WHEN dashboard loads THEN system SHALL show a list of all cards with SLA status at_risk or overdue, sorted overdue first
2. WHEN list renders THEN each item SHALL show: client name, project title, pipeline, current stage, SLA status badge, time remaining/overdue
3. WHEN admin clicks a card in the list THEN system SHALL open CardDetailSheet side panel with full card details
4. WHEN there are no urgent cards THEN system SHALL show success-colored empty state: "Nenhum card urgente"
5. WHEN list has > 10 items THEN system SHALL show scrollable list with fixed height

**Independent Test**: Create cards with overdue SLA, navigate to `/`, verify they appear in list, click one, verify side panel opens.

---

### P1: Period Selector - MVP

**User Story**: As an admin, I want to filter metrics by time period so that I can evaluate recent vs longer-term performance.

**Why P1**: Metricas sem contexto temporal nao sao acionaveis.

**Acceptance Criteria**:

1. WHEN dashboard loads THEN system SHALL show period selector with options: 7d, 30d, 90d (default: 30d)
2. WHEN admin selects a period THEN system SHALL recalculate throughput and compliance metrics for that window
3. WHEN period changes THEN SLA breakdown and urgent list SHALL remain unaffected (always real-time)
4. WHEN period is selected THEN throughput card SHALL show "X entregas nos ultimos Nd"

**Independent Test**: Switch between 7d/30d/90d, verify throughput number changes accordingly.

---

### P2: Throughput + Compliance Metrics

**User Story**: As an admin, I want to see delivery throughput and SLA compliance percentage so that I can measure team performance over time.

**Why P2**: Valuable but depends on having enough historical data to be meaningful.

**Acceptance Criteria**:

1. WHEN dashboard loads THEN system SHALL calculate throughput as count of cards that reached terminal stage within selected period
2. WHEN dashboard loads THEN system SHALL calculate SLA compliance as percentage of completed cards that were delivered within SLA deadline
3. WHEN no cards were completed in period THEN compliance SHALL show "—" instead of 0%

**Independent Test**: Complete cards within and outside SLA, verify throughput count and compliance percentage.

---

## Edge Cases

- WHEN admin has no pipeline access (impossible by role, but defensively) THEN system SHALL show empty dashboard
- WHEN Supabase query fails THEN system SHALL show error state with retry option
- WHEN cards are moved between pipelines during viewing THEN Realtime SHALL update dashboard stats automatically
- WHEN period filter results in zero completed cards THEN throughput SHALL show "0 entregas" and compliance "—"

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|---|---|---|---|
| DASH-01 | P1: KPI Stats Cards | Specify | Pending |
| DASH-02 | P1: Pipeline Breakdown | Specify | Pending |
| DASH-03 | P1: Urgent Cards List | Specify | Pending |
| DASH-04 | P1: Period Selector | Specify | Pending |
| DASH-05 | P2: Throughput + Compliance | Specify | Pending |

**Coverage:** 5 total, 0 mapped to tasks, 5 unmapped

---

## Success Criteria

- [ ] Admin abre dashboard e entende estado da producao em < 5 segundos
- [ ] Cards urgentes sao visiveis sem scroll no viewport padrao (1440px)
- [ ] Side panel abre inline sem navegar para outra pagina
- [ ] Metricas atualizam em real-time via Supabase subscriptions
- [ ] Zero errors no build gate (typecheck + lint + test + build)
