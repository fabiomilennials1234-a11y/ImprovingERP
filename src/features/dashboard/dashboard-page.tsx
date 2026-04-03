import { useState, useMemo } from 'react'
import { Loader2 } from 'lucide-react'
import { useHasRole } from '@/features/auth/hooks'
import { CardDetailSheet } from '@/features/pipelines/shared/components/card-detail-sheet'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'
import { useDashboardStats } from './hooks/use-dashboard-stats'
import { deriveDashboardMetrics } from './lib/metrics'
import type { Period } from './types'
import { PERIOD_DAYS } from './types'
import { StatCard } from './components/stat-card'
import { PipelineBreakdownBar } from './components/pipeline-breakdown-bar'
import { UrgentCardsList } from './components/urgent-cards-list'
import { PeriodSelector } from './components/period-selector'

export function DashboardPage() {
  const [period, setPeriod] = useState<Period>('30d')
  const [selectedCard, setSelectedCard] = useState<KanbanCardWithRelations | null>(null)

  const isAdmin = useHasRole('admin')
  const { data: cards, isLoading, error, refetch } = useDashboardStats()

  const metrics = useMemo(() => {
    if (!cards) return null
    return deriveDashboardMetrics(cards, period)
  }, [cards, period])

  // ── Loading ──

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="text-foreground-muted h-8 w-8 animate-spin" />
      </div>
    )
  }

  // ── Error ──

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-danger text-sm font-medium">
          Erro ao carregar dados do dashboard.
        </p>
        <button
          type="button"
          onClick={() => { void refetch() }}
          className="bg-surface-raised text-foreground hover:bg-surface-raised/80 rounded-lg px-4 py-2 text-sm font-medium transition"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  if (!metrics) return null

  const periodDays = PERIOD_DAYS[period]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Dashboard
        </h1>
        <PeriodSelector value={period} onChange={setPeriod} />
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Ativo"
          value={metrics.total}
          total={metrics.total}
        />
        <StatCard
          label="SLA OK"
          value={metrics.slaOk}
          total={metrics.total}
          variant="success"
        />
        <StatCard
          label="Em Risco"
          value={metrics.slaAtRisk}
          total={metrics.total}
          variant="warning"
        />
        <StatCard
          label="Atrasados"
          value={metrics.slaOverdue}
          total={metrics.total}
          variant="danger"
        />
      </div>

      {/* Throughput + Compliance */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface-raised border-border-subtle rounded-xl border p-5">
          <p className="text-foreground-muted text-xs font-medium tracking-wide uppercase">
            Entregas
          </p>
          <p className="text-foreground mt-3 text-3xl font-semibold tracking-tight">
            {metrics.throughput.toLocaleString('pt-BR')}
          </p>
          <p className="text-foreground-subtle mt-1.5 text-xs">
            nos {'\u00FAltimos'} {periodDays}d
          </p>
        </div>
        <div className="bg-surface-raised border-border-subtle rounded-xl border p-5">
          <p className="text-foreground-muted text-xs font-medium tracking-wide uppercase">
            Compliance
          </p>
          <p className="text-foreground mt-3 text-3xl font-semibold tracking-tight">
            {metrics.compliance !== null
              ? `${Math.round(metrics.compliance * 100)}%`
              : '\u2014'}
          </p>
          <p className="text-foreground-subtle mt-1.5 text-xs">
            {metrics.compliance !== null
              ? 'entregas dentro do SLA'
              : 'sem entregas no per\u00EDodo'}
          </p>
        </div>
      </div>

      {/* Pipeline Breakdown */}
      <section>
        <h2 className="text-foreground-muted mb-4 text-sm font-semibold uppercase tracking-wider">
          Pipelines
        </h2>
        <div className="space-y-3">
          {metrics.pipelineBreakdown.map((pb) => (
            <PipelineBreakdownBar
              key={pb.pipeline}
              pipeline={pb.pipeline}
              label={pb.label}
              total={pb.total}
              stages={pb.stages}
            />
          ))}
        </div>
      </section>

      {/* Urgent Cards */}
      <section>
        <h2 className="text-foreground-muted mb-4 text-sm font-semibold uppercase tracking-wider">
          Cards Urgentes
        </h2>
        <UrgentCardsList
          cards={metrics.urgentCards}
          onCardClick={(card) => { setSelectedCard(card) }}
        />
      </section>

      {/* Card Detail Sheet */}
      {selectedCard && (
        <CardDetailSheet
          card={selectedCard}
          pipeline={selectedCard.pipeline_type}
          isAdmin={isAdmin}
          onClose={() => { setSelectedCard(null) }}
        />
      )}
    </div>
  )
}
