import { cn } from '@/shared/lib/cn'
import type { Period } from '../types'

const PERIODS: Period[] = ['7d', '30d', '90d']

interface PeriodSelectorProps {
  value: Period
  onChange: (period: Period) => void
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  return (
    <div className="bg-surface inline-flex gap-1 rounded-lg p-1">
      {PERIODS.map((period) => (
        <button
          key={period}
          type="button"
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium transition',
            period === value
              ? 'bg-accent text-black'
              : 'bg-surface-raised text-foreground-muted hover:text-foreground',
          )}
          aria-pressed={period === value}
          onClick={() => {
            onChange(period)
          }}
        >
          {period}
        </button>
      ))}
    </div>
  )
}
