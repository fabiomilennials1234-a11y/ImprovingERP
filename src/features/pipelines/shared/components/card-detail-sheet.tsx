import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Tabs from '@radix-ui/react-tabs'
import {
  X,
  Lock,
  Unlock,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/shared/lib/cn'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType, Approval, AuditLog } from '@/shared/types'
import type { KanbanCardWithRelations } from '../types'
import type { StageConfig } from '../types'
import { getStageConfig, PIPELINE_CONFIGS } from '../config'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../lib/sla'
import { useMoveCard } from '../hooks/use-move-card'
import { useApproveCard, useRejectCard } from '../hooks/use-card-approval'
import { useAutoTransition } from '../hooks/use-auto-transition'
import { ScheduleCaptacaoSection } from '@/features/agenda/components/schedule-captacao-section'

// ── Helpers ──

function formatDate(dateString: string): string {
  return format(new Date(dateString), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })
}

// ── Sub-components ──

function StageBadge({ stage, pipeline }: { stage: string; pipeline: PipelineType }) {
  const config = getStageConfig(pipeline, stage)
  const label = config?.label ?? stage

  return (
    <span className="bg-surface-raised text-foreground-muted rounded-md px-2 py-0.5 text-xs font-medium">
      {label}
    </span>
  )
}

function SlaBadge({
  stageEnteredAt,
  slaHours,
}: {
  stageEnteredAt: string
  slaHours: number
}) {
  if (slaHours <= 0) return null

  const progress = calcSlaProgress(stageEnteredAt, slaHours)
  const status = calcSlaStatus(progress)
  const remaining = formatTimeRemaining(stageEnteredAt, slaHours)

  const colorMap: Record<string, string> = {
    ok: 'bg-success-muted text-success',
    at_risk: 'bg-warning-muted text-warning',
    overdue: 'bg-danger-muted text-danger',
  }

  return (
    <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', colorMap[status])}>
      {remaining}
    </span>
  )
}

function BlockToggle({
  cardId,
  isBlocked,
  pipeline,
}: {
  cardId: string
  isBlocked: boolean
  pipeline: PipelineType
}) {
  const [loading, setLoading] = useState(false)
  const queryClient = useQueryClient()

  async function toggle() {
    setLoading(true)
    const { error } = await supabase
      .from('kanban_cards')
      .update({ is_blocked: !isBlocked })
      .eq('id', cardId)

    if (error) {
      toast.error('Erro ao atualizar bloqueio')
    } else {
      toast.success(isBlocked ? 'Card desbloqueado' : 'Card bloqueado')
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards', pipeline] })
    }
    setLoading(false)
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={loading}
      className={cn(
        'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
        isBlocked
          ? 'bg-danger-muted text-danger hover:bg-danger-muted/50'
          : 'bg-surface-raised text-foreground-muted hover:bg-surface-raised/80',
      )}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : isBlocked ? (
        <Unlock className="h-3.5 w-3.5" />
      ) : (
        <Lock className="h-3.5 w-3.5" />
      )}
      {isBlocked ? 'Desbloquear' : 'Bloquear'}
    </button>
  )
}

interface UserOption {
  id: string
  full_name: string
  avatar_url: string | null
  role: string
}

function AssigneeSelector({
  cardId,
  currentAssigneeId,
  pipeline,
}: {
  cardId: string
  currentAssigneeId: string | null
  pipeline: PipelineType
}) {
  const queryClient = useQueryClient()

  const { data: users } = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, avatar_url, role')
        .in('role', ['redator', 'filmmaker', 'editor', 'admin'])
        .eq('is_active', true)
        .order('full_name')

      if (error) throw error
      return data as UserOption[]
    },
  })

  async function handleChange(value: string) {
    const assigneeId = value === '' ? null : value
    const { error } = await supabase
      .from('kanban_cards')
      .update({ assignee_id: assigneeId })
      .eq('id', cardId)

    if (error) {
      toast.error('Erro ao atualizar responsável')
    } else {
      toast.success('Responsável atualizado')
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards', pipeline] })
    }
  }

  return (
    <select
      value={currentAssigneeId ?? ''}
      onChange={(e) => void handleChange(e.target.value)}
      className="bg-surface-raised text-foreground border-border rounded-md border px-2 py-1.5 text-xs"
    >
      <option value="">Sem responsável</option>
      {users?.map((u) => (
        <option key={u.id} value={u.id}>
          {u.full_name}
        </option>
      ))}
    </select>
  )
}

function DetailsTab({
  card,
  pipeline,
  stageConfig,
}: {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  stageConfig: StageConfig | undefined
}) {
  const slaHours = stageConfig?.slaHours ?? 0
  const progress = slaHours > 0 ? calcSlaProgress(card.stage_entered_at, slaHours) : 0
  const clampedProgress = Math.min(progress, 1)

  return (
    <div className="space-y-5 p-4">
      {/* Pipeline & Cycle */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-foreground-muted mb-1 text-xs font-medium uppercase tracking-wider">
            Pipeline
          </p>
          <p className="text-foreground text-sm font-medium">
            {PIPELINE_CONFIGS[pipeline].label}
          </p>
        </div>
        <div>
          <p className="text-foreground-muted mb-1 text-xs font-medium uppercase tracking-wider">
            Ciclo
          </p>
          <p className="text-foreground text-sm font-medium">
            #{card.project.cycle_number}
          </p>
        </div>
      </div>

      {/* Dates */}
      <div className="space-y-3">
        <p className="text-foreground-muted text-xs font-medium uppercase tracking-wider">
          Datas
        </p>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-foreground-muted text-xs">Criado em</span>
            <span className="text-foreground text-xs">{formatDate(card.created_at)}</span>
          </div>
          {card.started_at && (
            <div className="flex items-center justify-between">
              <span className="text-foreground-muted text-xs">Iniciado em</span>
              <span className="text-foreground text-xs">{formatDate(card.started_at)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-foreground-muted text-xs">Entrou no estágio</span>
            <span className="text-foreground text-xs">{formatDate(card.stage_entered_at)}</span>
          </div>
        </div>
      </div>

      {/* SLA Progress */}
      {slaHours > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-foreground-muted text-xs font-medium uppercase tracking-wider">
              SLA
            </p>
            <span className="text-foreground-muted text-xs">
              {formatTimeRemaining(card.stage_entered_at, slaHours)}
            </span>
          </div>
          <div className="bg-surface-raised h-2 overflow-hidden rounded-full">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                progress >= 1
                  ? 'bg-danger'
                  : progress >= 0.8
                    ? 'bg-warning'
                    : 'bg-success',
              )}
              style={{ width: `${clampedProgress * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Schedule Captacao (filmmaker pipeline, marcando_captacao stage) */}
      {pipeline === 'filmmaker' && card.stage === 'marcando_captacao' && (
        <ScheduleCaptacaoSection cardId={card.id} />
      )}
    </div>
  )
}

function ApprovalsTab({
  card,
  pipeline,
  isAdmin,
  stageConfig,
}: {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  isAdmin: boolean
  stageConfig: StageConfig | undefined
}) {
  const [feedback, setFeedback] = useState('')
  const approveCard = useApproveCard()
  const rejectCard = useRejectCard()
  const autoTransition = useAutoTransition()

  const { data: approvals, isLoading } = useQuery({
    queryKey: ['approvals', card.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('approvals')
        .select('*')
        .eq('card_id', card.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as Approval[]
    },
  })

  const canApprove = isAdmin && stageConfig?.approval?.role === 'admin'

  function handleApprove() {
    approveCard.mutate(
      {
        cardId: card.id,
        cardStage: card.stage,
        pipeline,
        feedback: feedback || undefined,
      },
      {
        onSuccess: (result) => {
          toast.success('Card aprovado')
          setFeedback('')

          if (result.nextStage.autoTransition) {
            autoTransition.mutate({
              cardId: card.id,
              cardStage: result.nextStage.key,
              projectId: card.project_id,
              pipeline,
            })
          }
        },
        onError: () => {
          toast.error('Erro ao aprovar card')
        },
      },
    )
  }

  function handleReject() {
    if (!feedback.trim()) {
      toast.error('Feedback é obrigatório para rejeição')
      return
    }

    rejectCard.mutate(
      {
        cardId: card.id,
        cardStage: card.stage,
        pipeline,
        feedback,
      },
      {
        onSuccess: () => {
          toast.success('Card rejeitado')
          setFeedback('')
        },
        onError: () => {
          toast.error('Erro ao rejeitar card')
        },
      },
    )
  }

  const isPending = approveCard.isPending || rejectCard.isPending || autoTransition.isPending

  return (
    <div className="space-y-5 p-4">
      {/* Approval Actions */}
      {canApprove && (
        <div className="space-y-3">
          <p className="text-foreground text-sm font-medium">Ação de aprovação</p>
          <textarea
            value={feedback}
            onChange={(e) => { setFeedback(e.target.value) }}
            placeholder="Feedback (obrigatório para rejeição)"
            rows={3}
            className="bg-surface-raised border-border text-foreground placeholder:text-foreground-muted w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleApprove}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-md bg-success px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-success disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Aprovar
            </button>
            <button
              type="button"
              onClick={handleReject}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-danger disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              Rejeitar
            </button>
          </div>
        </div>
      )}

      {/* Approval History */}
      <div className="space-y-3">
        <p className="text-foreground text-sm font-medium">Histórico</p>
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="text-foreground-muted h-5 w-5 animate-spin" />
          </div>
        ) : approvals && approvals.length > 0 ? (
          <div className="space-y-2">
            {approvals.map((approval) => (
              <div
                key={approval.id}
                className={cn(
                  'rounded-md border px-3 py-2',
                  approval.status === 'approved'
                    ? 'border-success/30 bg-success-muted'
                    : approval.status === 'rejected'
                      ? 'border-danger/30 bg-danger-muted'
                      : 'border-border bg-surface-raised',
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      approval.status === 'approved'
                        ? 'text-success'
                        : approval.status === 'rejected'
                          ? 'text-danger'
                          : 'text-foreground-muted',
                    )}
                  >
                    {approval.status === 'approved'
                      ? 'Aprovado'
                      : approval.status === 'rejected'
                        ? 'Rejeitado'
                        : 'Pendente'}
                  </span>
                  <span className="text-foreground-muted text-xs">
                    {formatDate(approval.created_at)}
                  </span>
                </div>
                {approval.feedback && (
                  <p className="text-foreground-muted mt-1 text-xs">{approval.feedback}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-foreground-muted text-xs">Nenhuma aprovação registrada.</p>
        )}
      </div>
    </div>
  )
}

function ActivityTab({ card }: { card: KanbanCardWithRelations }) {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['audit_log', card.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .eq('entity_type', 'kanban_card')
        .eq('entity_id', card.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as AuditLog[]
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="text-foreground-muted h-5 w-5 animate-spin" />
      </div>
    )
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="p-4">
        <p className="text-foreground-muted text-xs">Nenhuma atividade registrada.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2 p-4">
      {logs.map((log) => (
        <div key={log.id} className="border-border border-b pb-2 last:border-0">
          <div className="flex items-center justify-between">
            <span className="text-foreground text-xs font-medium">{log.action}</span>
            <span className="text-foreground-muted text-xs">
              {formatDate(log.created_at)}
            </span>
          </div>
          {log.metadata && (
            <p className="text-foreground-muted mt-0.5 text-xs">
              {JSON.stringify(log.metadata)}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

function MoveToNextFooter({
  card,
  pipeline,
  nextStage,
}: {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  nextStage: StageConfig
}) {
  const moveCard = useMoveCard()
  const autoTransition = useAutoTransition()

  const isPending = moveCard.isPending || autoTransition.isPending

  function handleMove() {
    moveCard.mutate(
      {
        cardId: card.id,
        toStage: nextStage.key,
        toPosition: 0,
        pipeline,
      },
      {
        onSuccess: () => {
          toast.success(`Movido para ${nextStage.label}`)

          if (nextStage.autoTransition) {
            autoTransition.mutate({
              cardId: card.id,
              cardStage: nextStage.key,
              projectId: card.project_id,
              pipeline,
            })
          }
        },
        onError: () => {
          toast.error('Erro ao mover card')
        },
      },
    )
  }

  return (
    <div className="border-border border-t p-4">
      <button
        type="button"
        onClick={handleMove}
        disabled={isPending}
        className="bg-accent text-white hover:bg-accent/90 flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
        Mover para {nextStage.label}
      </button>
    </div>
  )
}

// ── Main Component ──

interface CardDetailSheetProps {
  card: KanbanCardWithRelations
  pipeline: PipelineType
  isAdmin: boolean
  onClose: () => void
}

export function CardDetailSheet({ card, pipeline, isAdmin, onClose }: CardDetailSheetProps) {
  const stageConfig = getStageConfig(pipeline, card.stage)
  const config = PIPELINE_CONFIGS[pipeline]

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => { window.removeEventListener('keydown', handleKeyDown) }
  }, [onClose])

  // Find next stage for "move to" button
  const currentIndex = config.stages.findIndex((s) => s.key === card.stage)
  const nextStage = currentIndex >= 0 ? config.stages[currentIndex + 1] : undefined

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/50"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onClose()
        }}
        role="button"
        tabIndex={-1}
        aria-label="Fechar painel"
      />

      {/* Sheet */}
      <div className="bg-surface border-border fixed top-0 right-0 z-50 flex h-full w-full max-w-lg flex-col border-l shadow-lg">
        {/* Header */}
        <div className="border-border flex items-start justify-between border-b p-4">
          <div className="min-w-0 flex-1">
            <p className="text-foreground-muted text-xs font-medium">
              {card.project.client.name}
            </p>
            <h2 className="text-foreground mt-0.5 truncate text-lg font-semibold">
              {card.project.title}
            </h2>
            <div className="mt-2 flex items-center gap-2">
              <StageBadge stage={card.stage} pipeline={pipeline} />
              <SlaBadge
                stageEnteredAt={card.stage_entered_at}
                slaHours={stageConfig?.slaHours ?? 0}
              />
              {card.is_blocked && (
                <span className="rounded-md bg-danger-muted px-2 py-0.5 text-xs font-medium text-danger">
                  Bloqueado
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-foreground-muted hover:text-foreground ml-2 rounded-md p-1 transition-colors"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Admin Actions Bar */}
        {isAdmin && (
          <div className="border-border flex items-center gap-3 border-b px-4 py-2">
            <BlockToggle
              cardId={card.id}
              isBlocked={card.is_blocked}
              pipeline={pipeline}
            />
            <AssigneeSelector
              cardId={card.id}
              currentAssigneeId={card.assignee_id}
              pipeline={pipeline}
            />
          </div>
        )}

        {/* Tabs */}
        <Tabs.Root defaultValue="detalhes" className="flex min-h-0 flex-1 flex-col">
          <Tabs.List className="border-border flex shrink-0 border-b">
            <Tabs.Trigger
              value="detalhes"
              className="text-foreground-muted data-[state=active]:text-foreground data-[state=active]:border-accent flex-1 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium transition-colors"
            >
              Detalhes
            </Tabs.Trigger>
            <Tabs.Trigger
              value="aprovacoes"
              className="text-foreground-muted data-[state=active]:text-foreground data-[state=active]:border-accent flex-1 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium transition-colors"
            >
              Aprovações
            </Tabs.Trigger>
            <Tabs.Trigger
              value="atividade"
              className="text-foreground-muted data-[state=active]:text-foreground data-[state=active]:border-accent flex-1 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium transition-colors"
            >
              Atividade
            </Tabs.Trigger>
          </Tabs.List>

          <div className="flex-1 overflow-y-auto">
            <Tabs.Content value="detalhes">
              <DetailsTab
                card={card}
                pipeline={pipeline}
                stageConfig={stageConfig}
              />
            </Tabs.Content>
            <Tabs.Content value="aprovacoes">
              <ApprovalsTab
                card={card}
                pipeline={pipeline}
                isAdmin={isAdmin}
                stageConfig={stageConfig}
              />
            </Tabs.Content>
            <Tabs.Content value="atividade">
              <ActivityTab card={card} />
            </Tabs.Content>
          </div>
        </Tabs.Root>

        {/* Footer */}
        {nextStage && !card.is_blocked && (
          <MoveToNextFooter card={card} pipeline={pipeline} nextStage={nextStage} />
        )}
      </div>
    </>
  )
}
