import type { PipelineType } from '@/shared/types'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'

// ── Period ──

export type Period = '7d' | '30d' | '90d'

export const PERIOD_DAYS: Record<Period, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

// ── Stage Breakdown ──

export interface StageBreakdown {
  key: string
  label: string
  count: number
  slaOk: number
  slaAtRisk: number
  slaOverdue: number
}

// ── Pipeline Breakdown ──

export interface PipelineBreakdownData {
  pipeline: PipelineType
  label: string
  total: number
  stages: StageBreakdown[]
}

// ── Dashboard Metrics ──

export interface DashboardMetrics {
  total: number
  slaOk: number
  slaAtRisk: number
  slaOverdue: number
  throughput: number
  compliance: number | null
  pipelineBreakdown: PipelineBreakdownData[]
  urgentCards: KanbanCardWithRelations[]
}
