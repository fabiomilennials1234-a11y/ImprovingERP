import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import { getStageConfig } from '../config'

interface TransitionInput {
  cardId: string
  cardStage: string
  projectId: string
  pipeline: PipelineType
}

export function useAutoTransition() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, cardStage, projectId, pipeline }: TransitionInput) => {
      const stageConfig = getStageConfig(pipeline, cardStage)

      if (stageConfig?.isTerminal) {
        // Editor final stage — complete the project
        const { error: cardError } = await supabase
          .from('kanban_cards')
          .update({ completed_at: new Date().toISOString() })
          .eq('id', cardId)
        if (cardError) throw cardError

        const { error: projectError } = await supabase
          .from('projects')
          .update({ status: 'completed' })
          .eq('id', projectId)
        if (projectError) throw projectError

        return { completed: true }
      }

      if (!stageConfig?.autoTransition) {
        throw new Error('Stage has no auto-transition config')
      }

      const { toPipeline, toStage } = stageConfig.autoTransition

      // 1. Mark current card as completed
      const { error: completeError } = await supabase
        .from('kanban_cards')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', cardId)
      if (completeError) throw completeError

      // 2. Create new card in next pipeline
      const { error: createError } = await supabase.from('kanban_cards').insert({
        project_id: projectId,
        pipeline_type: toPipeline,
        stage: toStage,
        position: 0,
        sla_status: 'ok',
        started_at: new Date().toISOString(),
        stage_entered_at: new Date().toISOString(),
      })
      if (createError) throw createError

      // 3. Update project to reflect new pipeline
      const roleMap: Record<PipelineType, string> = {
        redator: 'redator',
        filmmaker: 'filmmaker',
        editor: 'editor',
      }

      const { error: projectError } = await supabase
        .from('projects')
        .update({
          current_stage: toStage,
          current_assignee_role: roleMap[toPipeline],
        })
        .eq('id', projectId)
      if (projectError) throw projectError

      return { completed: false, toPipeline, toStage }
    },
    onSuccess: () => {
      // Invalidate all pipeline caches since transition crosses pipelines
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}
