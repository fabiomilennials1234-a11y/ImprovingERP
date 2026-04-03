import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'

const UNACKNOWLEDGED_COUNT_KEY = (userId: string) =>
  ['warnings', 'unacknowledged-count', userId] as const

export function useUnacknowledgedCount() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: UNACKNOWLEDGED_COUNT_KEY(userId),
    queryFn: async () => {
      const result = await supabase
        .from('warnings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .is('acknowledged_at', null)

      if (result.error) throw result.error
      return result.count ?? 0
    },
    enabled: Boolean(userId),
  })
}
