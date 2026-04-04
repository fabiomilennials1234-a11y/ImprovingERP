import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/shared/lib/cn'
import type { WarningWithIssuer } from '../types'
import { WARNING_LEVEL_LABELS } from '../types'

interface WarningCardProps {
  warning: WarningWithIssuer
  onAcknowledge: (id: string) => void
  isAcknowledging?: boolean
}

export function WarningCard({
  warning,
  onAcknowledge,
  isAcknowledging = false,
}: WarningCardProps) {
  const isThird = warning.level === 'third'
  const isAcknowledged = warning.acknowledged_at !== null

  return (
    <div className="bg-surface border-border rounded-xl border p-5">
      <div className="flex items-start justify-between gap-4">
        <span
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium',
            isThird
              ? 'bg-danger-muted text-danger'
              : 'bg-warning-muted text-warning',
          )}
        >
          {WARNING_LEVEL_LABELS[warning.level]}
        </span>

        <span className="text-foreground-muted text-xs shrink-0">
          {format(new Date(warning.created_at), "dd MMM yyyy 'às' HH:mm", {
            locale: ptBR,
          })}
        </span>
      </div>

      <p className="text-foreground mt-3 text-sm leading-relaxed">
        {warning.justification}
      </p>

      <p className="text-foreground-muted mt-2 text-xs">
        Emitida por {warning.issuer.full_name}
      </p>

      <div className="mt-4">
        {isAcknowledged ? (
          <p className="text-success-muted text-xs font-medium">
            Confirmado em{' '}
            {format(
              new Date(warning.acknowledged_at as string),
              "dd MMM yyyy 'às' HH:mm",
              { locale: ptBR },
            )}
          </p>
        ) : (
          <button
            type="button"
            disabled={isAcknowledging}
            onClick={() => {
              onAcknowledge(warning.id)
            }}
            className="bg-accent hover:bg-accent-hover rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-50"
          >
            {isAcknowledging ? 'Confirmando…' : 'Li e estou ciente'}
          </button>
        )}
      </div>
    </div>
  )
}
