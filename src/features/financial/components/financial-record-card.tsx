import { useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { FinancialRecord } from '@/shared/types'

interface FinancialRecordCardProps {
  record: FinancialRecord
  isAdmin: boolean
  onEdit?: () => void
  onMarkPaid?: () => void
}

function formatMonth(month: string): string {
  const label = format(new Date(month), 'MMMM yyyy', { locale: ptBR })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

export function FinancialRecordCard({
  record,
  isAdmin,
  onEdit,
  onMarkPaid,
}: FinancialRecordCardProps) {
  const [expanded, setExpanded] = useState(false)

  const isPaid = record.payment_date !== null
  const isPositive = record.net_total >= 0

  return (
    <div className="bg-surface border-border rounded-xl border">
      {/* Collapsed view */}
      <button
        type="button"
        onClick={() => {
          setExpanded((prev) => !prev)
        }}
        className="flex w-full items-center gap-4 px-5 py-4 text-left"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="text-foreground text-sm font-medium">
            {formatMonth(record.month)}
          </span>

          <span
            className={cn(
              'text-sm font-bold',
              isPositive ? 'text-success' : 'text-danger',
            )}
          >
            {formatCurrency(record.net_total)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium',
              isPaid
                ? 'bg-success-muted text-success'
                : 'bg-warning-muted text-warning',
            )}
          >
            {isPaid
              ? `Pago em ${format(new Date(record.payment_date as string), 'dd/MM/yyyy')}`
              : 'Pendente'}
          </span>

          {isAdmin && !isPaid && onMarkPaid && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onMarkPaid()
              }}
              className="bg-accent hover:bg-accent-hover rounded-lg px-3 py-1.5 text-xs font-medium text-white transition"
            >
              Marcar como pago
            </button>
          )}

          {isAdmin && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="text-foreground-muted hover:text-foreground rounded-lg border border-transparent px-3 py-1.5 text-xs font-medium transition hover:border-border"
            >
              Editar
            </button>
          )}

          <ChevronDown
            className={cn(
              'text-foreground-muted h-4 w-4 transition-transform duration-200',
              expanded && 'rotate-180',
            )}
          />
        </div>
      </button>

      {/* Expanded view */}
      {expanded && (
        <div className="border-border space-y-3 border-t px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="text-foreground-muted text-sm">Valor base</span>
            <span className="text-foreground text-sm">
              {formatCurrency(record.base_value)}
            </span>
          </div>

          <div>
            <span className="text-foreground-muted text-sm">Bônus</span>
            {record.bonuses.length > 0 ? (
              <ul className="mt-1.5 space-y-1">
                {record.bonuses.map((bonus, i) => (
                  <li
                    key={`bonus-${i.toString()}`}
                    className="flex items-center justify-between"
                  >
                    <span className="text-foreground text-sm">
                      {bonus.description}
                    </span>
                    <span className="text-success text-sm font-medium">
                      +{formatCurrency(bonus.value)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-foreground-muted mt-1 text-sm">Nenhum</p>
            )}
          </div>

          <div>
            <span className="text-foreground-muted text-sm">Penalidades</span>
            {record.penalties.length > 0 ? (
              <ul className="mt-1.5 space-y-1">
                {record.penalties.map((penalty, i) => (
                  <li
                    key={`penalty-${i.toString()}`}
                    className="flex items-center justify-between"
                  >
                    <span className="text-foreground text-sm">
                      {penalty.description}
                    </span>
                    <span className="text-danger text-sm font-medium">
                      -{formatCurrency(penalty.value)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-foreground-muted mt-1 text-sm">Nenhum</p>
            )}
          </div>

          <div className="border-border border-t pt-3">
            <div className="flex items-center justify-between">
              <span className="text-foreground text-base font-bold">
                Total líquido
              </span>
              <span
                className={cn(
                  'text-base font-bold',
                  isPositive ? 'text-success' : 'text-danger',
                )}
              >
                {formatCurrency(record.net_total)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
