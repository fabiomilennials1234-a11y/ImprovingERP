import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'

const DASHBOARD_CARDS_KEY = ['dashboard', 'kanban_cards'] as const

export function useDashboardStats() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: [...DASHBOARD_CARDS_KEY, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('kanban_cards')
        .select(`
          *,
          project:projects!inner(
            id,
            title,
            client_id,
            cycle_number,
            client:clients!inner(id, name)
          ),
          assignee:users(id, full_name, avatar_url)
        `)
        .order('position', { ascending: true })

      if (result.error) throw result.error
      return result.data as unknown as KanbanCardWithRelations[]
    },
    enabled: Boolean(user?.id),
  })

  // Realtime subscription — invalidate cache on any change
  useEffect(() => {
    if (!user?.id) return

    const channel = supabase
      .channel('dashboard_kanban_cards')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kanban_cards',
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: DASHBOARD_CARDS_KEY })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id, queryClient])

  return query
}
