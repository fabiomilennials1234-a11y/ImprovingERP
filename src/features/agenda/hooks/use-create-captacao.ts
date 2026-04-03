import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { Captacao } from '@/shared/types'

interface CreateCaptacaoInput {
  card_id: string
  scheduled_at: string
  location?: string
}

export function useCreateCaptacao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateCaptacaoInput): Promise<Captacao> => {
      // 1. Insert captacao record
      const captacaoResult = await supabase
        .from('captacoes')
        .insert({
          card_id: input.card_id,
          scheduled_at: input.scheduled_at,
          location: input.location ?? null,
          status: 'confirmed' as const,
          reschedule_count: 0,
          notes: null,
        })
        .select()
        .single()

      if (captacaoResult.error) throw captacaoResult.error

      // 2. Move card to captacao_marcada stage
      const cardResult = await supabase
        .from('kanban_cards')
        .update({
          stage: 'captacao_marcada',
          stage_entered_at: new Date().toISOString(),
        })
        .eq('id', input.card_id)

      if (cardResult.error) throw cardResult.error

      return captacaoResult.data as unknown as Captacao
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['captacoes'] })
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
    },
  })
}
