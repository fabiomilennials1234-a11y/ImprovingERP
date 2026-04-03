import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { MAX_RESCHEDULES, RESCHEDULE_MIN_HOURS } from '@/shared/lib/constants'
import type { Captacao } from '@/shared/types'

interface RescheduleCaptacaoInput {
  captacaoId: string
  cardId: string
  newDate: string
  justification: string
  currentRescheduleCount: number
  currentNotes: string | null
}

export function useRescheduleCaptacao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: RescheduleCaptacaoInput): Promise<Captacao> => {
      // 1. Validate reschedule count
      if (input.currentRescheduleCount >= MAX_RESCHEDULES) {
        throw new Error(
          `Máximo de ${String(MAX_RESCHEDULES)} remarcações atingido`,
        )
      }

      // 2. Validate new date is at least RESCHEDULE_MIN_HOURS from now
      const minDate = new Date(
        Date.now() + RESCHEDULE_MIN_HOURS * 60 * 60 * 1000,
      )
      if (new Date(input.newDate) < minDate) {
        throw new Error(
          `Nova data deve ser no mínimo ${String(RESCHEDULE_MIN_HOURS)}h a partir de agora`,
        )
      }

      // 3. Build updated notes with appended justification
      const timestamp = new Date().toISOString()
      const entry = `[${timestamp}] Remarcação: ${input.justification}`
      const updatedNotes = input.currentNotes
        ? `${input.currentNotes}\n${entry}`
        : entry

      // 4. Update captacao record
      const captacaoResult = await supabase
        .from('captacoes')
        .update({
          scheduled_at: input.newDate,
          reschedule_count: input.currentRescheduleCount + 1,
          status: 'rescheduled' as const,
          notes: updatedNotes,
        })
        .eq('id', input.captacaoId)
        .select()
        .single()

      if (captacaoResult.error) throw captacaoResult.error

      // 5. Move card to captacao_remarcada stage
      const cardResult = await supabase
        .from('kanban_cards')
        .update({
          stage: 'captacao_remarcada',
          stage_entered_at: new Date().toISOString(),
        })
        .eq('id', input.cardId)

      if (cardResult.error) throw cardResult.error

      return captacaoResult.data as unknown as Captacao
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['captacoes'] })
      void queryClient.invalidateQueries({ queryKey: ['kanban_cards'] })
    },
  })
}
