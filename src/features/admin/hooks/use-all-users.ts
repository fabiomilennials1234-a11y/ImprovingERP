import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { User } from '@/shared/types'

const ADMIN_USERS_KEY = ['admin', 'users'] as const

export function useAllUsers() {
  return useQuery({
    queryKey: [...ADMIN_USERS_KEY],
    queryFn: async () => {
      const result = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as User[]
    },
  })
}
