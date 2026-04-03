import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Notification } from '@/shared/types'

const NOTIFICATIONS_LIST_KEY = (userId: string) =>
  ['notifications', 'list', userId] as const

export function useNotifications() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: NOTIFICATIONS_LIST_KEY(userId),
    queryFn: async () => {
      const result = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20)

      if (result.error) throw result.error
      return result.data as Notification[]
    },
    enabled: Boolean(user?.id),
  })
}
