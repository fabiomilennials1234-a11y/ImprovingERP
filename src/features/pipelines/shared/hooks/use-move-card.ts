import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'

interface MoveCardInput {
  cardId: string
  toStage: string
  toPosition: number
  pipeline: PipelineType
}

export function useMoveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, toStage, toPosition }: MoveCardInput) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .update({
          stage: toStage,
          position: toPosition,
        })
        .eq('id', cardId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
    },
  })
}
