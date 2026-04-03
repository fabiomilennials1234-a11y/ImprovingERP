import * as Tooltip from '@radix-ui/react-tooltip'
import { cn } from '@/shared/lib/cn'
import type { StageBreakdown } from '../types'
import type { PipelineType } from '@/shared/types'

interface PipelineBreakdownBarProps {
  pipeline: PipelineType
  label: string
  total: number
  stages: StageBreakdown[]
}

type SlaSegmentColor = 'success' | 'warning' | 'danger'

function dominantSlaColor(stage: StageBreakdown): SlaSegmentColor {
  if (stage.slaOverdue > 0) return 'danger'
  if (stage.slaAtRisk > 0) return 'warning'
  return 'success'
}

const segmentColors: Record<SlaSegmentColor, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

const tooltipTextColors: Record<SlaSegmentColor, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

export function PipelineBreakdownBar({
  label,
  total,
  stages,
}: PipelineBreakdownBarProps) {
  if (total === 0) {
    return (
      <div className="bg-surface-raised border-border-subtle rounded-xl border p-5">
        <div className="flex items-center justify-between">
          <p className="text-foreground-muted text-xs font-medium tracking-wide uppercase">
            {label}
          </p>
          <span className="text-foreground-subtle text-xs">0 cards</span>
        </div>
        <div className="mt-3 flex h-3 items-center">
          <p className="text-foreground-subtle text-xs italic">Nenhum card</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface-raised border-border-subtle rounded-xl border p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-foreground-muted text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        <span className="text-foreground-subtle text-xs tabular-nums">
          {total} {total === 1 ? 'card' : 'cards'}
        </span>
      </div>

      <Tooltip.Provider delayDuration={200} skipDelayDuration={100}>
        <div className="bg-surface flex h-3 overflow-hidden rounded-full">
          {stages
            .filter((s) => s.count > 0)
            .map((stage, index, filtered) => {
              const pct = (stage.count / total) * 100
              const color = dominantSlaColor(stage)
              const isFirst = index === 0
              const isLast = index === filtered.length - 1

              return (
                <Tooltip.Root key={stage.key}>
                  <Tooltip.Trigger asChild>
                    <div
                      className={cn(
                        'h-full min-w-[2px] transition-all',
                        segmentColors[color],
                        isFirst && 'rounded-l-full',
                        isLast && 'rounded-r-full',
                      )}
                      style={{ width: `${pct}%` }}
                      role="meter"
                      aria-label={`${stage.label}: ${stage.count} cards`}
                      aria-valuenow={stage.count}
                      aria-valuemin={0}
                      aria-valuemax={total}
                    />
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      sideOffset={6}
                      className={cn(
                        'bg-surface-raised border-border rounded-lg border px-3 py-2 shadow-md',
                        'animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
                      )}
                    >
                      <p className="text-foreground text-xs font-semibold">
                        {stage.label}
                      </p>
                      <p className={cn('mt-0.5 text-xs font-medium', tooltipTextColors[color])}>
                        {stage.count} {stage.count === 1 ? 'card' : 'cards'}
                      </p>
                      <Tooltip.Arrow className="fill-surface-raised" />
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              )
            })}
        </div>
      </Tooltip.Provider>
    </div>
  )
}
