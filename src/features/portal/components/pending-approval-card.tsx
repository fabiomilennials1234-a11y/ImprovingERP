import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle2, XCircle, Loader2, Clock } from 'lucide-react'
import { toast } from 'sonner'

import { cn } from '@/shared/lib/cn'
import { useApproveCard, useRejectCard } from '@/features/pipelines/shared/hooks/use-card-approval'
import { useAutoTransition } from '@/features/pipelines/shared/hooks/use-auto-transition'
import type { ApprovalWithCard } from '../types'

// ── Types ──

interface PendingApprovalCardProps {
  approval: ApprovalWithCard
  onActionComplete: () => void
}

// ── Helpers ──

const PIPELINE_LABELS: Record<string, string> = {
  redator: 'Redator',
  filmmaker: 'Filmmaker',
  editor: 'Editor',
}

// ── Component ──

export function PendingApprovalCard({ approval, onActionComplete }: PendingApprovalCardProps) {
  const [isRejecting, setIsRejecting] = useState(false)
  const [feedback, setFeedback] = useState('')

  const approveCard = useApproveCard()
  const rejectCard = useRejectCard()
  const autoTransition = useAutoTransition()

  const { card } = approval
  const { project } = card

  const waitingSince = formatDistanceToNow(new Date(approval.created_at), {
    addSuffix: true,
    locale: ptBR,
  })

  const isPending =
    approveCard.isPending || rejectCard.isPending || autoTransition.isPending

  function handleApprove() {
    approveCard.mutate(
      {
        cardId: card.id,
        cardStage: card.stage,
        pipeline: card.pipeline_type,
      },
      {
        onSuccess: (result) => {
          toast.success('Aprovado com sucesso')

          // Check if the next stage has autoTransition
          if (result.nextStage.autoTransition) {
            autoTransition.mutate(
              {
                cardId: card.id,
                cardStage: result.nextStage.key,
                projectId: project.id,
                pipeline: card.pipeline_type,
              },
              {
                onSuccess: () => {
                  onActionComplete()
                },
                onError: () => {
                  toast.error('Erro na transição automática')
                  onActionComplete()
                },
              },
            )
          } else {
            onActionComplete()
          }
        },
        onError: () => {
          toast.error('Erro ao aprovar')
        },
      },
    )
  }

  function handleReject() {
    if (!isRejecting) {
      setIsRejecting(true)
      return
    }

    if (!feedback.trim()) {
      toast.error('Feedback é obrigatório para rejeição')
      return
    }

    rejectCard.mutate(
      {
        cardId: card.id,
        cardStage: card.stage,
        pipeline: card.pipeline_type,
        feedback: feedback.trim(),
      },
      {
        onSuccess: () => {
          toast.success('Rejeitado — enviado para ajustes')
          setIsRejecting(false)
          setFeedback('')
          onActionComplete()
        },
        onError: () => {
          toast.error('Erro ao rejeitar')
        },
      },
    )
  }

  function handleCancelReject() {
    setIsRejecting(false)
    setFeedback('')
  }

  return (
    <div className="bg-surface border-border rounded-xl border p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-foreground truncate text-sm font-semibold">
            {project.title}
          </h3>
          <p className="text-foreground-muted mt-0.5 text-xs">
            {project.client.name}
          </p>
        </div>

        <span className="bg-surface-raised text-foreground-muted shrink-0 rounded-md px-2.5 py-1 text-xs font-medium">
          {PIPELINE_LABELS[card.pipeline_type] ?? card.pipeline_type}
        </span>
      </div>

      {/* Time waiting */}
      <div className="text-foreground-muted mt-3 flex items-center gap-1.5 text-xs">
        <Clock size={12} className="shrink-0" />
        <span>Aguardando {waitingSince}</span>
      </div>

      {/* Rejection feedback area */}
      {isRejecting && (
        <div className="mt-4 space-y-2">
          <textarea
            value={feedback}
            onChange={(e: React.SyntheticEvent<HTMLTextAreaElement>) => {
              setFeedback(e.currentTarget.value)
            }}
            placeholder="Descreva o motivo da rejeição..."
            rows={3}
            className={cn(
              'border-border bg-background text-foreground placeholder:text-foreground-muted w-full resize-none rounded-lg border px-3 py-2 text-sm',
              'focus:border-accent focus:ring-accent/20 focus:outline-none focus:ring-2',
            )}
          />
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2">
        {!isRejecting ? (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                handleApprove()
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition',
                'bg-success text-white hover:bg-success/90',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              {approveCard.isPending || autoTransition.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}
              Aprovar
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                handleReject()
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition',
                'bg-danger-muted text-danger hover:bg-danger-muted/80',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              <XCircle size={14} />
              Rejeitar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                handleReject()
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition',
                'bg-danger text-white hover:bg-danger/90',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              {rejectCard.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <XCircle size={14} />
              )}
              Confirmar rejeição
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                handleCancelReject()
              }}
              className="text-foreground-muted hover:text-foreground rounded-lg px-3 py-2 text-sm font-medium transition"
            >
              Cancelar
            </button>
          </>
        )}
      </div>
    </div>
  )
}
