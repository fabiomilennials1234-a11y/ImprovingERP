import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { FinancialRecord, BonusItem, PenaltyItem } from '@/shared/types'

export interface UpdateRecordInput {
  id: string
  base_value?: number
  bonuses?: BonusItem[]
  penalties?: PenaltyItem[]
  payment_date?: string | null
}

export function useUpdateRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateRecordInput): Promise<FinancialRecord> => {
      const { id, ...fields } = input

      const result = await supabase
        .from('financial_records')
        .update(fields)
        .eq('id', id)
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
