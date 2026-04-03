import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { CaptacaoWithRelations } from '../types'

const CAPTACOES_KEY = ['captacoes'] as const

export function useCaptacoes(filmmakerFilter?: string) {
  const query = useQuery({
    queryKey: [...CAPTACOES_KEY, filmmakerFilter ?? 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('captacoes')
        .select(`
          *,
          card:kanban_cards!card_id(
            id,
            pipeline_type,
            assignee_id,
            project:projects!project_id(
              id,
              title,
              client:clients!client_id(
                id,
                name
              )
            ),
            assignee:users!assignee_id(
              id,
              full_name,
              avatar_url
            )
          )
        `)
        .order('scheduled_at', { ascending: true })

      if (error) throw error
      return data as unknown as CaptacaoWithRelations[]
    },
  })

  const filtered = useMemo(() => {
    if (!query.data) return undefined
    if (!filmmakerFilter) return query.data
    return query.data.filter((c) => c.card.assignee_id === filmmakerFilter)
  }, [query.data, filmmakerFilter])

  return {
    ...query,
    data: filtered,
  }
}
