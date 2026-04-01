import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Lock } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { StageConfig, KanbanCardWithRelations } from '../types'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../lib/sla'

interface KanbanCardProps {
  card: KanbanCardWithRelations
  stageConfig: StageConfig
  pipeline: string
  isAdmin: boolean
  onClick: () => void
  isDragOverlay?: boolean
}

const SLA_COLORS = {
  ok: { bar: 'bg-success', text: 'text-success', bg: 'bg-success-muted' },
  at_risk: { bar: 'bg-warning', text: 'text-warning', bg: 'bg-warning-muted' },
  overdue: { bar: 'bg-danger', text: 'text-danger', bg: 'bg-danger-muted' },
} as const

export function KanbanCard({
  card,
  stageConfig,
  pipeline: _pipeline,
  isAdmin,
  onClick,
  isDragOverlay,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: card.is_blocked && !isAdmin,
    data: { stage: card.stage },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const now = new Date()
  const progress = calcSlaProgress(card.stage_entered_at, stageConfig.slaHours, now)
  const slaStatus = stageConfig.slaHours > 0 ? calcSlaStatus(progress) : 'ok'
  const timeRemaining = formatTimeRemaining(card.stage_entered_at, stageConfig.slaHours, now)
  const colors = SLA_COLORS[slaStatus]
  const hasPendingApproval = Boolean(stageConfig.approval)

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={isDragOverlay ? undefined : style}
      {...(isDragOverlay ? {} : attributes)}
      {...(isDragOverlay ? {} : listeners)}
      onClick={onClick}
      className={cn(
        'cursor-pointer rounded-xl bg-surface-raised p-3.5 transition',
        'hover:ring-1 hover:ring-border',
        isDragging && 'opacity-40',
        isDragOverlay && 'rotate-2 shadow-lg',
        card.is_blocked && 'opacity-60 ring-1 ring-danger/25',
        slaStatus === 'overdue' && !card.is_blocked && 'ring-1 ring-danger/20',
      )}
    >
      {/* Header: client name + badges */}
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-foreground-subtle text-[10px] font-medium uppercase tracking-wider">
          {card.project.client.name}
        </span>
        <div className="flex items-center gap-1.5">
          {card.is_blocked && (
            <span className="text-danger flex items-center gap-1 text-[10px] font-medium">
              <Lock size={10} /> Bloqueado
            </span>
          )}
          {hasPendingApproval && !card.is_blocked && (
            <span className="bg-info-muted text-info rounded px-1.5 py-0.5 text-[9px] font-medium">
              Aguardando {stageConfig.approval?.role === 'admin' ? 'Gestor' : 'Cliente'}
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <p className="text-foreground text-sm font-semibold leading-tight">
        {card.project.title}
      </p>

      {/* SLA bar */}
      {stageConfig.slaHours > 0 && (
        <div className="mt-2.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-foreground-subtle text-[10px]">SLA</span>
            <span className={cn('text-[10px] font-medium', colors.text)}>
              {timeRemaining}
            </span>
          </div>
          <div className="bg-surface h-[3px] overflow-hidden rounded-full">
            <div
              className={cn('h-full rounded-full transition-all', colors.bar)}
              style={{ width: `${Math.min(progress * 100, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer: assignee + cycle */}
      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {card.assignee ? (
            <>
              <div className="bg-accent-muted text-accent flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold">
                {card.assignee.full_name.charAt(0).toUpperCase()}
              </div>
              <span className="text-foreground-subtle text-[11px]">
                {card.assignee.full_name.split(' ')[0]}
              </span>
            </>
          ) : (
            <span className="text-foreground-subtle text-[11px] italic">
              Sem atribuir
            </span>
          )}
        </div>
        <span className="text-foreground-subtle text-[10px]">
          Ciclo {card.project.cycle_number}
        </span>
      </div>
    </div>
  )
}
