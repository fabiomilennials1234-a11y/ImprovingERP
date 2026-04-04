import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/shared/lib/cn'
import type { ApprovalWithCard } from '../types'

interface ApprovalHistoryProps {
  approvals: ApprovalWithCard[]
}

const STATUS_CONFIG = {
  approved: {
    label: 'Aprovado',
    bg: 'bg-success-muted',
    text: 'text-success',
  },
  rejected: {
    label: 'Rejeitado',
    bg: 'bg-danger-muted',
    text: 'text-danger',
  },
  pending: {
    label: 'Pendente',
    bg: 'bg-warning-muted',
    text: 'text-warning',
  },
} as const

export function ApprovalHistory({ approvals }: ApprovalHistoryProps) {
  if (approvals.length === 0) return null

  return (
    <section>
      <h2 className="text-foreground-muted text-sm font-semibold uppercase tracking-wider">
        Histórico de aprovações
      </h2>

      <div className="mt-4 space-y-3">
        {approvals.map((approval) => {
          const config = STATUS_CONFIG[approval.status]

          return (
            <div
              key={approval.id}
              className="bg-surface border-border rounded-lg border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-foreground text-sm font-medium">
                  {approval.card.project.title}
                </p>

                <span
                  className={cn(
                    'shrink-0 rounded-md px-2.5 py-1 text-xs font-medium',
                    config.bg,
                    config.text,
                  )}
                >
                  {config.label}
                </span>
              </div>

              {approval.status === 'rejected' && approval.feedback && (
                <p className="text-foreground-muted mt-2 text-sm leading-relaxed">
                  {approval.feedback}
                </p>
              )}

              <p className="text-foreground-subtle mt-2 text-xs">
                {format(new Date(approval.created_at), "dd MMM yyyy 'às' HH:mm", {
                  locale: ptBR,
                })}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
