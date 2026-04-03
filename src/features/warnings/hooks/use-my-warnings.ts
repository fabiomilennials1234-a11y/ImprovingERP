import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { WarningWithIssuer } from '../types'

const MY_WARNINGS_KEY = (userId: string) =>
  ['warnings', 'mine', userId] as const

export function useMyWarnings() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: MY_WARNINGS_KEY(userId),
    queryFn: async (): Promise<WarningWithIssuer[]> => {
      const result = await supabase
        .from('warnings')
        .select('*, issuer:users!issued_by(id, full_name)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as unknown as WarningWithIssuer[]
    },
    enabled: Boolean(userId),
  })
}
