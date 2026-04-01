import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { PipelineType } from '@/shared/types'
import type { KanbanCard } from '@/shared/types/database'

interface MoveCardInput {
  cardId: string
  toStage: string
  toPosition: number
  pipeline: PipelineType
}

export function useMoveCard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ cardId, toStage, toPosition }: MoveCardInput): Promise<KanbanCard> => {
      const result = await supabase
        .from('kanban_cards')
        .update({
          stage: toStage,
          position: toPosition,
        })
        .eq('id', cardId)
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as unknown as KanbanCard
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['kanban_cards', variables.pipeline],
      })
    },
  })
}
