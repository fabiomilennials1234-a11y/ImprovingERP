import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'

const WARNING_COUNT_KEY = (userId: string) =>
  ['warnings', 'count', userId] as const

export function useWarningCount(userId: string) {
  return useQuery({
    queryKey: WARNING_COUNT_KEY(userId),
    queryFn: async () => {
      const result = await supabase
        .from('warnings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)

      if (result.error) throw result.error
      return result.count ?? 0
    },
    enabled: Boolean(userId),
  })
}
