import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import { getStageConfig, PIPELINE_CONFIGS } from '../config'

interface ApproveInput {
  cardId: string
  cardStage: string
  pipeline: PipelineType
  feedback?: string
}

interface RejectInput {
  cardId: string
  cardStage: string
  pipeline: PipelineType
  feedback: string
}

export function useApproveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, pipeline, feedback }: ApproveInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)
      if (!stageConfig?.approval) throw new Error('Stage has no approval config')

      // 1. Insert approval record
      const { error: approvalError } = await supabase.from('approvals').insert({
        card_id: cardId,
        approver_role: stageConfig.approval.role,
        approver_id: (await supabase.auth.getUser()).data.user?.id,
        status: 'approved',
        feedback: feedback ?? null,
      })
      if (approvalError) throw approvalError

      // 2. Move card to next stage
      const config = PIPELINE_CONFIGS[pipeline]
      const currentIndex = config.stages.findIndex((s) => s.key === cardStage)
      if (currentIndex === -1) throw new Error('Stage not found in pipeline config')

      // Safe: we verified currentIndex !== -1, and the next stage must exist for approval flows
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const nextStage = config.stages[currentIndex + 1]!

      if (!nextStage) throw new Error('No next stage after approval')

      const { error: moveError } = await supabase
        .from('kanban_cards')
        .update({ stage: nextStage.key, position: 0 })
        .eq('id', cardId)

      if (moveError) throw moveError

      return { nextStage }
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
      void queryClient.invalidateQueries({ queryKey: ['approvals'] })
    },
  })
}

export function useRejectCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, pipeline, feedback }: RejectInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)
      if (!stageConfig?.approval) throw new Error('Stage has no approval config')

      // 1. Insert rejection record
      const { error: approvalError } = await supabase.from('approvals').insert({
        card_id: cardId,
        approver_role: stageConfig.approval.role,
        approver_id: (await supabase.auth.getUser()).data.user?.id,
        status: 'rejected',
        feedback,
      })
      if (approvalError) throw approvalError

      // 2. Move card to ajustes
      const { error: moveError } = await supabase
        .from('kanban_cards')
        .update({ stage: stageConfig.approval.onReject, position: 0 })
        .eq('id', cardId)

      if (moveError) throw moveError
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
      void queryClient.invalidateQueries({ queryKey: ['approvals'] })
    },
  })
}
