import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { MonthlySummary } from '../types'

interface MonthlySummaryCardProps {
  summary: MonthlySummary
  expanded: boolean
  onToggle: () => void
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export function MonthlySummaryCard({
  summary,
  expanded,
  onToggle,
}: MonthlySummaryCardProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="bg-surface border-border w-full rounded-xl border p-5 text-left transition hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="grid flex-1 grid-cols-3 gap-4">
          {/* Receita */}
          <div>
            <p className="text-foreground-muted text-xs font-medium uppercase tracking-wider">
              Receita
            </p>
            <p className="text-success mt-1 text-xl font-semibold tabular-nums">
              {formatBRL(summary.totalRevenue)}
            </p>
          </div>

          {/* Despesa */}
          <div>
            <p className="text-foreground-muted text-xs font-medium uppercase tracking-wider">
              Despesa
            </p>
            <p className="text-danger mt-1 text-xl font-semibold tabular-nums">
              {formatBRL(summary.totalExpense)}
            </p>
          </div>

          {/* Saldo */}
          <div>
            <p className="text-foreground-muted text-xs font-medium uppercase tracking-wider">
              Saldo
            </p>
            <p
              className={cn(
                'mt-1 text-xl font-semibold tabular-nums',
                summary.balance >= 0 ? 'text-success' : 'text-danger',
              )}
            >
              {formatBRL(summary.balance)}
            </p>
          </div>
        </div>

        <ChevronDown
          size={20}
          className={cn(
            'text-foreground-muted ml-4 shrink-0 transition-transform duration-200',
            expanded && 'rotate-180',
          )}
        />
      </div>
    </button>
  )
}
