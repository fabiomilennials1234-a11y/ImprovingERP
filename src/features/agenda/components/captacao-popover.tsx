import { useEffect, useRef } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { X, MapPin, Calendar, ArrowRight, RefreshCw } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'
import { MAX_RESCHEDULES } from '@/shared/lib/constants'
import type { CaptacaoWithRelations } from '../types'

interface CaptacaoPopoverProps {
  captacao: CaptacaoWithRelations
  anchorRect: { x: number; y: number } | null
  onClose: () => void
  onReschedule: () => void
}

const STATUS_CONFIG = {
  confirmed: { label: 'Confirmado', className: 'bg-success-muted text-success' },
  rescheduled: { label: 'Reagendado', className: 'bg-warning-muted text-warning' },
  cancelled: { label: 'Cancelado', className: 'bg-danger-muted text-danger' },
} as const

function formatScheduledDate(dateString: string): string {
  return format(new Date(dateString), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })
}

export function CaptacaoPopover({
  captacao,
  anchorRect,
  onClose,
  onReschedule,
}: CaptacaoPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    // Defer so the click that opened the popover doesn't immediately close it
    const timeout = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 0)

    return () => {
      clearTimeout(timeout)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  // Close on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [onClose])

  if (!anchorRect) return null

  const { card } = captacao
  const { project } = card
  const statusConfig = STATUS_CONFIG[captacao.status]
  const canReschedule = captacao.reschedule_count < MAX_RESCHEDULES

  // Position: try to place to the right of the click, fall back left if near viewport edge
  const popoverWidth = 320
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1920
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 1080
  const left =
    anchorRect.x + popoverWidth + 16 > viewportWidth
      ? anchorRect.x - popoverWidth - 8
      : anchorRect.x + 8
  const top = Math.min(anchorRect.y - 8, viewportHeight - 400)

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Detalhes da captação: ${project.title}`}
      className={cn(
        'fixed z-50 w-80 rounded-xl border border-border bg-surface-raised shadow-lg',
        'animate-in fade-in-0 zoom-in-95',
      )}
      style={{ left, top }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 p-4 pb-0">
        <div className="min-w-0 flex-1">
          <p className="text-foreground-muted text-[11px] font-medium uppercase tracking-wider">
            {project.client.name}
          </p>
          <h3 className="text-foreground mt-0.5 text-sm font-semibold leading-tight">
            {project.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            'text-foreground-muted hover:text-foreground -mr-1 -mt-1 shrink-0 rounded-lg p-1.5 transition',
            'hover:bg-surface',
          )}
          aria-label="Fechar"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-3 p-4">
        {/* Status badge */}
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'rounded-md px-2 py-0.5 text-[11px] font-medium',
              statusConfig.className,
            )}
          >
            {statusConfig.label}
          </span>
          <span className="text-foreground-muted text-[11px]">
            {captacao.reschedule_count}/{MAX_RESCHEDULES} reagendamentos
          </span>
        </div>

        {/* Date/time */}
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-foreground-muted shrink-0" />
          <span className="text-foreground text-sm">
            {formatScheduledDate(captacao.scheduled_at)}
          </span>
        </div>

        {/* Location (if set) */}
        {captacao.location && (
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-foreground-muted shrink-0" />
            <span className="text-foreground text-sm">{captacao.location}</span>
          </div>
        )}

        {/* Assignee */}
        {card.assignee && (
          <div className="flex items-center gap-2">
            <div className="bg-accent-muted text-accent flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold">
              {card.assignee.full_name.charAt(0).toUpperCase()}
            </div>
            <span className="text-foreground-muted text-sm">
              {card.assignee.full_name}
            </span>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-2 border-t border-border p-4 pt-3">
        <button
          type="button"
          onClick={() => {
            if (canReschedule) {
              onReschedule()
            }
          }}
          disabled={!canReschedule}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
            canReschedule
              ? 'bg-surface text-foreground hover:bg-surface-hover'
              : 'cursor-not-allowed text-foreground-muted opacity-50',
          )}
        >
          <RefreshCw size={13} />
          {canReschedule ? 'Reagendar' : 'Limite atingido'}
        </button>

        <Link
          to={`/pipeline/${card.pipeline_type}`}
          className={cn(
            'ml-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
            'text-accent hover:text-accent/80',
          )}
        >
          Ver Card
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  )
}
