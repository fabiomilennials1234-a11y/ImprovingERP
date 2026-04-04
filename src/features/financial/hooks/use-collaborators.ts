import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { User } from '@/shared/types'

const COLLABORATORS_KEY = ['financial', 'collaborators'] as const

export function useCollaborators() {
  const user = useCurrentUser()

  return useQuery({
    queryKey: [...COLLABORATORS_KEY, user?.id],
    queryFn: async (): Promise<User[]> => {
      const result = await supabase
        .from('users')
        .select('*')
        .in('role', ['redator', 'filmmaker', 'editor'])
        .eq('is_active', true)
        .order('full_name', { ascending: true })

      if (result.error) throw result.error
      return result.data as User[]
    },
    enabled: Boolean(user?.id),
  })
}
