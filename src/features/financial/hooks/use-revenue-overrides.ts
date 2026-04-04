import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { RevenueOverride } from '../types'

const REVENUE_OVERRIDES_KEY = ['revenue_overrides'] as const

export function useRevenueOverrides(month: string) {
  const user = useCurrentUser()

  return useQuery({
    queryKey: [...REVENUE_OVERRIDES_KEY, month, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('revenue_overrides')
        .select('*')
        .eq('month', month)

      if (result.error) throw result.error
      return result.data as RevenueOverride[]
    },
    enabled: Boolean(user?.id),
  })
}

export function useSetRevenueOverride() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: {
      client_id: string
      month: string
      override_value: number
      notes: string | null
    }) => {
      const result = await supabase
        .from('revenue_overrides')
        .upsert(input, { onConflict: 'client_id,month' })
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as RevenueOverride
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: REVENUE_OVERRIDES_KEY })
    },
  })
}
