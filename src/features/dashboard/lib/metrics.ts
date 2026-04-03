import type { PipelineType } from '@/shared/types'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'
import { PIPELINE_CONFIGS, getPipelineColumns } from '@/features/pipelines/shared/config'
import type { Period, DashboardMetrics, PipelineBreakdownData, StageBreakdown } from '../types'
import { PERIOD_DAYS } from '../types'

/**
 * Pure function that derives all dashboard metrics from a list of kanban cards
 * and the selected time period.
 *
 * This is the single source of truth for dashboard KPIs:
 * - SLA status counts (ok / at_risk / overdue)
 * - Throughput (completions within period window)
 * - Compliance (% of period completions that were NOT overdue; null if no completions)
 * - Pipeline breakdown with per-stage SLA distribution
 * - Urgent cards (at_risk + overdue), sorted overdue-first
 */
export function deriveDashboardMetrics(
  cards: KanbanCardWithRelations[],
  period: Period,
  now: Date = new Date(),
): DashboardMetrics {
  const total = cards.length

  // ── SLA status counts ──
  let slaOk = 0
  let slaAtRisk = 0
  let slaOverdue = 0

  for (const card of cards) {
    switch (card.sla_status) {
      case 'ok':
        slaOk++
        break
      case 'at_risk':
        slaAtRisk++
        break
      case 'overdue':
        slaOverdue++
        break
    }
  }

  // ── Throughput and compliance ──
  const periodMs = PERIOD_DAYS[period] * 24 * 60 * 60 * 1000
  const windowStart = new Date(now.getTime() - periodMs)

  const completedInPeriod = cards.filter(
    (card) => card.completed_at != null && new Date(card.completed_at) >= windowStart,
  )

  const throughput = completedInPeriod.length

  const compliance =
    throughput > 0
      ? completedInPeriod.filter((card) => card.sla_status !== 'overdue').length / throughput
      : null

  // ── Pipeline breakdown ──
  const pipelineBreakdown = buildPipelineBreakdown(cards)

  // ── Urgent cards ──
  const urgentCards = cards
    .filter((card) => card.sla_status === 'at_risk' || card.sla_status === 'overdue')
    .sort((a, b) => {
      // Overdue first, then at_risk
      if (a.sla_status === 'overdue' && b.sla_status !== 'overdue') return -1
      if (a.sla_status !== 'overdue' && b.sla_status === 'overdue') return 1
      return 0
    })

  return {
    total,
    slaOk,
    slaAtRisk,
    slaOverdue,
    throughput,
    compliance,
    pipelineBreakdown,
    urgentCards,
  }
}

// ── Internal helpers ──

function buildPipelineBreakdown(cards: KanbanCardWithRelations[]): PipelineBreakdownData[] {
  const pipelineTypes: PipelineType[] = ['redator', 'filmmaker', 'editor']

  // Group cards by pipeline_type
  const cardsByPipeline = new Map<PipelineType, KanbanCardWithRelations[]>()
  for (const card of cards) {
    const existing = cardsByPipeline.get(card.pipeline_type)
    if (existing) {
      existing.push(card)
    } else {
      cardsByPipeline.set(card.pipeline_type, [card])
    }
  }

  return pipelineTypes.map((pipelineType) => {
    const config = PIPELINE_CONFIGS[pipelineType]
    const pipelineCards = cardsByPipeline.get(pipelineType) ?? []
    const columns = getPipelineColumns(pipelineType)

    // Group cards by stage
    const cardsByStage = new Map<string, KanbanCardWithRelations[]>()
    for (const card of pipelineCards) {
      const existing = cardsByStage.get(card.stage)
      if (existing) {
        existing.push(card)
      } else {
        cardsByStage.set(card.stage, [card])
      }
    }

    // Build stage breakdowns in config-defined order
    const stages: StageBreakdown[] = columns.map((col) => {
      const stageCards = cardsByStage.get(col.key) ?? []
      let stageOk = 0
      let stageAtRisk = 0
      let stageOverdue = 0

      for (const card of stageCards) {
        switch (card.sla_status) {
          case 'ok':
            stageOk++
            break
          case 'at_risk':
            stageAtRisk++
            break
          case 'overdue':
            stageOverdue++
            break
        }
      }

      return {
        key: col.key,
        label: col.label,
        count: stageCards.length,
        slaOk: stageOk,
        slaAtRisk: stageAtRisk,
        slaOverdue: stageOverdue,
      }
    })

    return {
      pipeline: pipelineType,
      label: config.label,
      total: pipelineCards.length,
      stages,
    }
  })
}
