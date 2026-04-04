import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { FinancialRecord } from '@/shared/types'

const FINANCIAL_RECORDS_KEY = (userId: string) =>
  ['financial', 'records', userId] as const

export function useFinancialRecords(userId: string | null) {
  return useQuery({
    queryKey: FINANCIAL_RECORDS_KEY(userId ?? ''),
    queryFn: async (): Promise<FinancialRecord[]> => {
      const result = await supabase
        .from('financial_records')
        .select('*')
        .eq('user_id', userId ?? '')
        .order('month', { ascending: false })

      if (result.error) throw result.error
      return result.data as FinancialRecord[]
    },
    enabled: Boolean(userId),
  })
}
