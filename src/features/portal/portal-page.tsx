import { useState, useMemo } from 'react'
import { Loader2, MessageSquare } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

import { useCurrentUser } from '@/features/auth/hooks'
import { usePendingApprovals } from './hooks/use-pending-approvals'
import { useApprovalHistory } from './hooks/use-approval-history'
import { useMyFeedbacks } from './hooks/use-my-feedbacks'
import { useCompletedProjects } from './hooks/use-completed-projects'

import { PendingApprovalCard } from './components/pending-approval-card'
import { FeedbackDialog } from './components/feedback-dialog'
import { ApprovalHistory } from './components/approval-history'
import { FeedbackHistory } from './components/feedback-history'

// ── Types ──

interface FeedbackTarget {
  projectId: string
  clientId: string
  title: string
}

// ── Component ──

export function PortalPage() {
  const user = useCurrentUser()

  const pending = usePendingApprovals()
  const history = useApprovalHistory()
  const feedbacks = useMyFeedbacks()
  const completed = useCompletedProjects()

  const [feedbackTarget, setFeedbackTarget] = useState<FeedbackTarget | null>(
    null,
  )

  // Cross-reference completed projects with feedbacks to find eligible ones
  const eligibleProjects = useMemo(() => {
    if (!completed.data || !feedbacks.data) return []
    const reviewedIds = new Set(feedbacks.data.map((f) => f.project_id))
    return completed.data.filter((p) => !reviewedIds.has(p.id))
  }, [completed.data, feedbacks.data])

  // ── Loading ──

  const isLoading =
    pending.isLoading || history.isLoading || feedbacks.isLoading || completed.isLoading

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="text-foreground-muted h-8 w-8 animate-spin" />
      </div>
    )
  }

  // ── Error ──

  const error = pending.error ?? history.error ?? feedbacks.error ?? completed.error

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-danger text-sm font-medium">
          Erro ao carregar dados do portal.
        </p>
        <button
          type="button"
          onClick={() => {
            void pending.refetch()
            void history.refetch()
            void feedbacks.refetch()
            void completed.refetch()
          }}
          className="bg-surface-raised text-foreground hover:bg-surface-raised/80 rounded-lg px-4 py-2 text-sm font-medium transition"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <h1 className="text-foreground text-2xl font-bold tracking-tight">
        Meus Projetos
      </h1>

      {/* Aprovações Pendentes */}
      {pending.data && pending.data.length > 0 && (
        <section>
          <h2 className="text-foreground-muted mb-3 text-sm font-semibold uppercase tracking-wider">
            Aprovações Pendentes
          </h2>
          <div className="space-y-3">
            {pending.data.map((approval) => (
              <PendingApprovalCard
                key={approval.id}
                approval={approval}
                onActionComplete={() => {
                  void pending.refetch()
                  void history.refetch()
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Dar Feedback */}
      {eligibleProjects.length > 0 && (
        <section>
          <h2 className="text-foreground-muted mb-3 text-sm font-semibold uppercase tracking-wider">
            Dar Feedback
          </h2>
          <div className="space-y-3">
            {eligibleProjects.map((project) => (
              <div
                key={project.id}
                className="bg-surface border-border flex items-center justify-between gap-4 rounded-xl border p-5"
              >
                <p className="text-foreground min-w-0 truncate text-sm font-semibold">
                  {project.title}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackTarget({
                      projectId: project.id,
                      clientId: project.client_id,
                      title: project.title,
                    })
                  }}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition',
                    'bg-accent text-black hover:bg-accent-hover',
                  )}
                >
                  <MessageSquare size={14} />
                  Dar Feedback
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Histórico */}
      {((history.data && history.data.length > 0) ||
        (feedbacks.data && feedbacks.data.length > 0)) && (
        <section className="space-y-6">
          <h2 className="text-foreground-muted text-sm font-semibold uppercase tracking-wider">
            Histórico
          </h2>
          {history.data && history.data.length > 0 && (
            <ApprovalHistory approvals={history.data} />
          )}
          {feedbacks.data && feedbacks.data.length > 0 && (
            <FeedbackHistory feedbacks={feedbacks.data} />
          )}
        </section>
      )}

      {/* Feedback Dialog */}
      <FeedbackDialog
        projectId={feedbackTarget?.projectId ?? ''}
        clientId={feedbackTarget?.clientId ?? ''}
        projectTitle={feedbackTarget?.title ?? ''}
        open={feedbackTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setFeedbackTarget(null)
            void feedbacks.refetch()
          }
        }}
      />
    </div>
  )
}
