import { describe, it, expect } from 'vitest'
import { deriveDashboardMetrics } from '../metrics'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'
import type { PipelineType } from '@/shared/types'

// ── Helpers ──

const NOW = new Date('2026-04-03T12:00:00Z')

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString()
}

function makeCard(
  overrides: Partial<KanbanCardWithRelations> & {
    pipeline_type: PipelineType
    sla_status: string
    stage: string
  },
): KanbanCardWithRelations {
  const id = overrides.id ?? crypto.randomUUID()
  return {
    id,
    project_id: overrides.project_id ?? 'proj-1',
    pipeline_type: overrides.pipeline_type,
    stage: overrides.stage,
    position: overrides.position ?? 0,
    assignee_id: overrides.assignee_id ?? null,
    started_at: overrides.started_at ?? NOW.toISOString(),
    completed_at: overrides.completed_at ?? null,
    sla_deadline: overrides.sla_deadline ?? null,
    sla_status: overrides.sla_status,
    is_blocked: overrides.is_blocked ?? false,
    block_reason: overrides.block_reason ?? null,
    stage_entered_at: overrides.stage_entered_at ?? NOW.toISOString(),
    created_at: overrides.created_at ?? NOW.toISOString(),
    updated_at: overrides.updated_at ?? NOW.toISOString(),
    project: overrides.project ?? {
      id: 'proj-1',
      title: 'Test Project',
      client_id: 'client-1',
      cycle_number: 1,
      client: { id: 'client-1', name: 'Test Client' },
    },
    assignee: overrides.assignee ?? null,
  }
}

// ── Tests ──

describe('deriveDashboardMetrics', () => {
  it('returns zero counts for empty cards', () => {
    const result = deriveDashboardMetrics([], '30d', NOW)

    expect(result.total).toBe(0)
    expect(result.slaOk).toBe(0)
    expect(result.slaAtRisk).toBe(0)
    expect(result.slaOverdue).toBe(0)
    expect(result.throughput).toBe(0)
    expect(result.compliance).toBeNull()
    expect(result.urgentCards).toHaveLength(0)
    // Pipeline breakdowns should still exist (one per pipeline)
    expect(result.pipelineBreakdown).toHaveLength(3)
    expect(result.pipelineBreakdown.every((p) => p.total === 0)).toBe(true)
  })

  it('counts SLA statuses correctly with mixed cards', () => {
    const cards = [
      makeCard({ pipeline_type: 'redator', stage: 'fazendo', sla_status: 'ok' }),
      makeCard({ pipeline_type: 'redator', stage: 'fazendo', sla_status: 'ok' }),
      makeCard({ pipeline_type: 'filmmaker', stage: 'decupagem', sla_status: 'at_risk' }),
      makeCard({ pipeline_type: 'editor', stage: 'a_fazer', sla_status: 'overdue' }),
      makeCard({ pipeline_type: 'editor', stage: 'fazendo', sla_status: 'overdue' }),
    ]

    const result = deriveDashboardMetrics(cards, '30d', NOW)

    expect(result.total).toBe(5)
    expect(result.slaOk).toBe(2)
    expect(result.slaAtRisk).toBe(1)
    expect(result.slaOverdue).toBe(2)
  })

  it('counts throughput only for cards completed within the period window', () => {
    const cards = [
      // Completed 5 days ago -> within 7d window
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(5),
      }),
      // Completed 3 days ago -> within 7d window
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(3),
      }),
      // Completed 10 days ago -> outside 7d window
      makeCard({
        pipeline_type: 'filmmaker',
        stage: 'aprovacao_gestor',
        sla_status: 'ok',
        completed_at: daysAgo(10),
      }),
      // Not completed
      makeCard({
        pipeline_type: 'editor',
        stage: 'fazendo',
        sla_status: 'ok',
      }),
    ]

    const result = deriveDashboardMetrics(cards, '7d', NOW)

    expect(result.throughput).toBe(2)
  })

  it('computes compliance as fraction of non-overdue completions in period', () => {
    const cards = [
      // Completed in period, not overdue
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(2),
      }),
      // Completed in period, not overdue
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'at_risk',
        completed_at: daysAgo(5),
      }),
      // Completed in period, overdue -> non-compliant
      makeCard({
        pipeline_type: 'editor',
        stage: 'aprovado',
        sla_status: 'overdue',
        completed_at: daysAgo(1),
      }),
    ]

    const result = deriveDashboardMetrics(cards, '30d', NOW)

    // 2 out of 3 were not overdue
    expect(result.compliance).toBeCloseTo(2 / 3)
  })

  it('returns null compliance when no completions exist in period', () => {
    const cards = [
      // Completed outside 7d window
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(20),
      }),
      // Not completed
      makeCard({
        pipeline_type: 'editor',
        stage: 'fazendo',
        sla_status: 'ok',
      }),
    ]

    const result = deriveDashboardMetrics(cards, '7d', NOW)

    expect(result.compliance).toBeNull()
    expect(result.throughput).toBe(0)
  })

  it('builds pipeline breakdown with correct stage counts and order', () => {
    const cards = [
      makeCard({ pipeline_type: 'redator', stage: 'backlog', sla_status: 'ok' }),
      makeCard({ pipeline_type: 'redator', stage: 'fazendo', sla_status: 'at_risk' }),
      makeCard({ pipeline_type: 'redator', stage: 'fazendo', sla_status: 'overdue' }),
      makeCard({ pipeline_type: 'redator', stage: 'ajustes', sla_status: 'ok' }),
    ]

    const result = deriveDashboardMetrics(cards, '30d', NOW)

    const redatorBreakdown = result.pipelineBreakdown.find((p) => p.pipeline === 'redator')
    expect(redatorBreakdown).toBeDefined()
    expect(redatorBreakdown?.total).toBe(4)
    expect(redatorBreakdown?.label).toBe('Redator')

    // Stages should be in config order: backlog, a_fazer, fazendo, feito, aprovacao_gestor, aprovacao_cliente, ajustes
    const stageKeys = redatorBreakdown?.stages.map((s) => s.key)
    expect(stageKeys).toEqual([
      'backlog',
      'a_fazer',
      'fazendo',
      'feito',
      'aprovacao_gestor',
      'aprovacao_cliente',
      'ajustes',
    ])

    // Verify specific stage counts
    const backlog = redatorBreakdown?.stages.find((s) => s.key === 'backlog')
    expect(backlog?.count).toBe(1)
    expect(backlog?.slaOk).toBe(1)
    expect(backlog?.slaAtRisk).toBe(0)
    expect(backlog?.slaOverdue).toBe(0)

    const fazendo = redatorBreakdown?.stages.find((s) => s.key === 'fazendo')
    expect(fazendo?.count).toBe(2)
    expect(fazendo?.slaOk).toBe(0)
    expect(fazendo?.slaAtRisk).toBe(1)
    expect(fazendo?.slaOverdue).toBe(1)

    const ajustes = redatorBreakdown?.stages.find((s) => s.key === 'ajustes')
    expect(ajustes?.count).toBe(1)
    expect(ajustes?.slaOk).toBe(1)

    // Empty stages still appear
    const aFazer = redatorBreakdown?.stages.find((s) => s.key === 'a_fazer')
    expect(aFazer?.count).toBe(0)
  })

  it('filters and sorts urgent cards with overdue first', () => {
    const atRisk1 = makeCard({
      id: 'at-risk-1',
      pipeline_type: 'redator',
      stage: 'fazendo',
      sla_status: 'at_risk',
    })
    const overdue1 = makeCard({
      id: 'overdue-1',
      pipeline_type: 'editor',
      stage: 'a_fazer',
      sla_status: 'overdue',
    })
    const ok1 = makeCard({
      id: 'ok-1',
      pipeline_type: 'filmmaker',
      stage: 'backlog',
      sla_status: 'ok',
    })
    const atRisk2 = makeCard({
      id: 'at-risk-2',
      pipeline_type: 'filmmaker',
      stage: 'decupagem',
      sla_status: 'at_risk',
    })
    const overdue2 = makeCard({
      id: 'overdue-2',
      pipeline_type: 'redator',
      stage: 'feito',
      sla_status: 'overdue',
    })

    const result = deriveDashboardMetrics(
      [atRisk1, overdue1, ok1, atRisk2, overdue2],
      '30d',
      NOW,
    )

    expect(result.urgentCards).toHaveLength(4)
    // 'ok' card should be excluded
    expect(result.urgentCards.find((c) => c.id === 'ok-1')).toBeUndefined()
    // Overdue cards should come first
    expect(result.urgentCards[0]?.sla_status).toBe('overdue')
    expect(result.urgentCards[1]?.sla_status).toBe('overdue')
    // Then at_risk
    expect(result.urgentCards[2]?.sla_status).toBe('at_risk')
    expect(result.urgentCards[3]?.sla_status).toBe('at_risk')
  })

  it('handles all three period values correctly', () => {
    const cards = [
      // Completed 8 days ago -> in 30d and 90d, NOT in 7d
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(8),
      }),
      // Completed 35 days ago -> in 90d, NOT in 7d or 30d
      makeCard({
        pipeline_type: 'editor',
        stage: 'aprovado',
        sla_status: 'ok',
        completed_at: daysAgo(35),
      }),
      // Completed 2 days ago -> in all periods
      makeCard({
        pipeline_type: 'filmmaker',
        stage: 'aprovacao_gestor',
        sla_status: 'ok',
        completed_at: daysAgo(2),
      }),
    ]

    const result7d = deriveDashboardMetrics(cards, '7d', NOW)
    const result30d = deriveDashboardMetrics(cards, '30d', NOW)
    const result90d = deriveDashboardMetrics(cards, '90d', NOW)

    expect(result7d.throughput).toBe(1)
    expect(result30d.throughput).toBe(2)
    expect(result90d.throughput).toBe(3)
  })

  it('includes all three pipelines in breakdown even when only one has cards', () => {
    const cards = [
      makeCard({ pipeline_type: 'filmmaker', stage: 'decupagem', sla_status: 'ok' }),
    ]

    const result = deriveDashboardMetrics(cards, '30d', NOW)

    expect(result.pipelineBreakdown).toHaveLength(3)

    const pipelines = result.pipelineBreakdown.map((p) => p.pipeline)
    expect(pipelines).toEqual(['redator', 'filmmaker', 'editor'])

    const filmmakerBreakdown = result.pipelineBreakdown.find((p) => p.pipeline === 'filmmaker')
    expect(filmmakerBreakdown?.total).toBe(1)

    const redatorBreakdown = result.pipelineBreakdown.find((p) => p.pipeline === 'redator')
    expect(redatorBreakdown?.total).toBe(0)
    // Even empty pipelines have stages
    expect(redatorBreakdown?.stages.length).toBeGreaterThan(0)
    expect(redatorBreakdown?.stages.every((s) => s.count === 0)).toBe(true)
  })

  it('correctly handles cards completed exactly at the period boundary', () => {
    // Completed exactly 30 days ago (on the boundary)
    const cards = [
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(30),
      }),
    ]

    const result = deriveDashboardMetrics(cards, '30d', NOW)

    // At exactly the boundary, the completion time equals windowStart
    // new Date(completed_at) >= windowStart should be true
    expect(result.throughput).toBe(1)
  })

  it('computes 100% compliance when all completions are non-overdue', () => {
    const cards = [
      makeCard({
        pipeline_type: 'redator',
        stage: 'aprovacao_cliente',
        sla_status: 'ok',
        completed_at: daysAgo(1),
      }),
      makeCard({
        pipeline_type: 'editor',
        stage: 'aprovado',
        sla_status: 'at_risk',
        completed_at: daysAgo(3),
      }),
    ]

    const result = deriveDashboardMetrics(cards, '7d', NOW)

    expect(result.compliance).toBe(1)
  })
})
