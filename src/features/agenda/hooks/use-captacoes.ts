import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { CaptacaoWithRelations } from '../types'

const CAPTACOES_KEY = ['captacoes'] as const

export function useCaptacoes(filmmakerFilter?: string) {
  const user = useCurrentUser()

  const query = useQuery({
    queryKey: [...CAPTACOES_KEY, user?.id, filmmakerFilter ?? 'all'],
    queryFn: async () => {
      const result = await supabase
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

      if (result.error) throw result.error
      return result.data as unknown as CaptacaoWithRelations[]
    },
    enabled: Boolean(user?.id),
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
