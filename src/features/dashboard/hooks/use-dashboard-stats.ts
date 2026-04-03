import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { KanbanCardWithRelations } from '@/features/pipelines/shared/types'

const DASHBOARD_CARDS_KEY = ['dashboard', 'kanban_cards'] as const

export function useDashboardStats() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: DASHBOARD_CARDS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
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

      if (error) throw error
      return data as unknown as KanbanCardWithRelations[]
    },
  })

  // Realtime subscription — invalidate cache on any change
  useEffect(() => {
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
  }, [queryClient])

  return query
}
