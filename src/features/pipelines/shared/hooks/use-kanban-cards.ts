import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { PipelineType } from '@/shared/types'
import type { KanbanCardWithRelations, CardsByStage } from '../types'
import { getPipelineColumns } from '../config'

const CARDS_KEY = (pipeline: PipelineType) => ['kanban_cards', pipeline] as const

export function useKanbanCards(pipeline: PipelineType) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: [...CARDS_KEY(pipeline), user?.id],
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
        .eq('pipeline_type', pipeline)
        .is('completed_at', null)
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
      .channel(`kanban_cards_${pipeline}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kanban_cards',
          filter: `pipeline_type=eq.${pipeline}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: CARDS_KEY(pipeline) })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id, pipeline, queryClient])

  return query
}

/** Group flat card array into a Record keyed by stage */
export function groupCardsByStage(
  cards: KanbanCardWithRelations[],
  pipeline: PipelineType,
): CardsByStage {
  const columns = getPipelineColumns(pipeline)
  const grouped: CardsByStage = {}

  for (const col of columns) {
    grouped[col.key] = []
  }

  for (const card of cards) {
    const bucket = grouped[card.stage]
    if (bucket) {
      bucket.push(card)
    }
  }

  return grouped
}
