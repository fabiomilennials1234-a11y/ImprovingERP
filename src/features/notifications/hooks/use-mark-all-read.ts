import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Notification } from '@/shared/types'

export function useMarkAllRead() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const userId = user?.id ?? ''

  return useMutation({
    mutationFn: async () => {
      const result = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .is('read_at', null)

      if (result.error) throw result.error
    },
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: ['notifications', 'list', userId],
      })
      await queryClient.cancelQueries({
        queryKey: ['notifications', 'unread-count', userId],
      })

      const previousList = queryClient.getQueryData<Notification[]>([
        'notifications',
        'list',
        userId,
      ])
      const previousCount = queryClient.getQueryData<number>([
        'notifications',
        'unread-count',
        userId,
      ])

      // Optimistically mark all as read
      if (previousList) {
        const now = new Date().toISOString()
        queryClient.setQueryData<Notification[]>(
          ['notifications', 'list', userId],
          previousList.map((n) =>
            n.read_at === null ? { ...n, read_at: now } : n,
          ),
        )
      }

      // Optimistically set count to zero
      queryClient.setQueryData<number>(
        ['notifications', 'unread-count', userId],
        0,
      )

      return { previousList, previousCount }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(
          ['notifications', 'list', userId],
          context.previousList,
        )
      }
      if (typeof context?.previousCount === 'number') {
        queryClient.setQueryData(
          ['notifications', 'unread-count', userId],
          context.previousCount,
        )
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ['notifications', 'unread-count', userId],
      })
      void queryClient.invalidateQueries({
        queryKey: ['notifications', 'list', userId],
      })
    },
  })
}
