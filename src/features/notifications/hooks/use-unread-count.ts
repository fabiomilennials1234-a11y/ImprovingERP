import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'

const UNREAD_COUNT_KEY = (userId: string) =>
  ['notifications', 'unread-count', userId] as const

export function useUnreadCount() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const userId = user?.id ?? ''

  const query = useQuery({
    queryKey: UNREAD_COUNT_KEY(userId),
    queryFn: async () => {
      const result = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .is('read_at', null)

      if (result.error) throw result.error
      return result.count ?? 0
    },
    enabled: Boolean(user?.id),
  })

  // Realtime: invalidate on INSERT so the badge updates instantly
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`notifications_unread_${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: UNREAD_COUNT_KEY(userId),
          })
          void queryClient.invalidateQueries({
            queryKey: ['notifications', 'list', userId],
          })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, queryClient])

  return query
}
