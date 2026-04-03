import { cn } from '@/shared/lib/cn'
import { PIPELINE_LABELS } from '@/shared/lib/constants'
import type { PipelineType } from '@/shared/types'
import { getStageConfig } from '@/features/pipelines/shared/config'
import { formatTimeRemaining } from '@/features/pipelines/shared/lib/sla'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'

// ── Types ──

interface UrgentCardsListProps {
  cards: KanbanCardWithRelations[]
  onCardClick: (card: KanbanCardWithRelations) => void
}

// ── SLA styling ──

const SLA_BADGE_STYLES = {
  overdue: {
    bg: 'bg-danger-muted',
    text: 'text-danger',
    label: 'Atrasado',
  },
  at_risk: {
    bg: 'bg-warning-muted',
    text: 'text-warning',
    label: 'Em risco',
  },
  ok: {
    bg: 'bg-success-muted',
    text: 'text-success',
    label: 'No prazo',
  },
} as const

const PIPELINE_BADGE_STYLES: Record<PipelineType, { bg: string; text: string }> = {
  redator: { bg: 'bg-accent-muted/60', text: 'text-accent' },
  filmmaker: { bg: 'bg-info-muted/60', text: 'text-info' },
  editor: { bg: 'bg-warning-muted/60', text: 'text-warning' },
}

// ── Helpers ──

const SLA_SORT_ORDER: Record<string, number> = {
  overdue: 0,
  at_risk: 1,
  ok: 2,
}

function sortByUrgency(cards: KanbanCardWithRelations[]): KanbanCardWithRelations[] {
  return [...cards].sort((a, b) => {
    const aOrder = SLA_SORT_ORDER[a.sla_status] ?? 2
    const bOrder = SLA_SORT_ORDER[b.sla_status] ?? 2
    if (aOrder !== bOrder) return aOrder - bOrder

    // Within the same urgency group, earlier stage_entered_at first (longer in stage)
    return new Date(a.stage_entered_at).getTime() - new Date(b.stage_entered_at).getTime()
  })
}

// ── Component ──

export function UrgentCardsList({ cards, onCardClick }: UrgentCardsListProps) {
  if (cards.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-border bg-surface-raised px-6 py-10">
        <p className="bg-success-muted text-success rounded-lg px-4 py-2 text-sm font-medium">
          Nenhum card urgente
        </p>
      </div>
    )
  }

  const sorted = sortByUrgency(cards)

  return (
    <div className="max-h-[420px] overflow-y-auto rounded-xl border border-border">
      <ul className="divide-y divide-border">
        {sorted.map((card) => (
          <UrgentCardRow
            key={card.id}
            card={card}
            onClick={() => { onCardClick(card) }}
          />
        ))}
      </ul>
    </div>
  )
}

// ── Row ──

interface UrgentCardRowProps {
  card: KanbanCardWithRelations
  onClick: () => void
}

function UrgentCardRow({ card, onClick }: UrgentCardRowProps) {
  const slaKey = card.sla_status === 'overdue' || card.sla_status === 'at_risk' ? card.sla_status : 'ok'
  const slaStyle = SLA_BADGE_STYLES[slaKey]
  const pipelineStyle = PIPELINE_BADGE_STYLES[card.pipeline_type]
  const stageConfig = getStageConfig(card.pipeline_type, card.stage)
  const stageLabel = stageConfig?.label ?? card.stage
  const slaHours = stageConfig?.slaHours ?? 0
  const timeInfo = formatTimeRemaining(card.stage_entered_at, slaHours)

  const clientInitial = card.project.client.name.charAt(0).toUpperCase()

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex w-full items-center gap-3.5 px-4 py-3 text-left transition',
          'bg-surface hover:bg-surface-raised',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset',
          'cursor-pointer',
        )}
      >
        {/* Avatar initial */}
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-muted text-[11px] font-semibold text-accent"
          aria-hidden="true"
        >
          {clientInitial}
        </div>

        {/* Client + project */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-medium uppercase tracking-wider text-foreground-subtle">
            {card.project.client.name}
          </p>
          <p className="truncate text-sm font-semibold leading-tight text-foreground">
            {card.project.title}
          </p>
        </div>

        {/* Pipeline + stage badges */}
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          <span
            className={cn(
              'rounded px-2 py-0.5 text-[10px] font-medium',
              pipelineStyle.bg,
              pipelineStyle.text,
            )}
          >
            {PIPELINE_LABELS[card.pipeline_type]}
          </span>
          <span className="rounded bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-foreground-subtle">
            {stageLabel}
          </span>
        </div>

        {/* SLA badge + time */}
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            className={cn(
              'rounded px-2 py-0.5 text-[10px] font-semibold',
              slaStyle.bg,
              slaStyle.text,
            )}
          >
            {slaStyle.label}
          </span>
          {timeInfo && (
            <span className={cn('text-[10px] font-medium', slaStyle.text)}>
              {timeInfo}
            </span>
          )}
        </div>
      </button>
    </li>
  )
}
