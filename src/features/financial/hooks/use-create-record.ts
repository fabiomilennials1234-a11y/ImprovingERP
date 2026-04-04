import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { FinancialRecord, BonusItem, PenaltyItem } from '@/shared/types'

export interface CreateRecordInput {
  user_id: string
  month: string
  base_value: number
  bonuses: BonusItem[]
  penalties: PenaltyItem[]
  payment_date: string | null
}

export function useCreateRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateRecordInput): Promise<FinancialRecord> => {
      const result = await supabase
        .from('financial_records')
        .insert({
          user_id: input.user_id,
          month: input.month,
          base_value: input.base_value,
          bonuses: input.bonuses,
          penalties: input.penalties,
          payment_date: input.payment_date,
        })
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as unknown as FinancialRecord
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['financial'] })
    },
  })
}
