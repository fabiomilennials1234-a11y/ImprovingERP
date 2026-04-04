import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { User } from '@/shared/types'

export function useAllUsers() {
  const currentUser = useCurrentUser()

  return useQuery({
    queryKey: ['admin', 'users', currentUser?.id],
    queryFn: async () => {
      const result = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as User[]
    },
    enabled: Boolean(currentUser?.id),
  })
}
