import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Project } from '@/shared/types'

type CompletedProject = Pick<Project, 'id' | 'title' | 'client_id'>

const COMPLETED_PROJECTS_KEY = (userId: string) =>
  ['portal', 'completed-projects', userId] as const

export function useCompletedProjects() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: COMPLETED_PROJECTS_KEY(userId),
    // RLS policy 'projects_select_client' scopes results to current user's client
    queryFn: async (): Promise<CompletedProject[]> => {
      const result = await supabase
        .from('projects')
        .select('id, title, client_id')
        .eq('status', 'completed')

      if (result.error) throw result.error
      return result.data as unknown as CompletedProject[]
    },
    enabled: Boolean(user?.id),
  })
}
