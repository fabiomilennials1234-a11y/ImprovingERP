import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Notification } from '@/shared/types'

export function useMarkAsRead() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const userId = user?.id ?? ''

  return useMutation({
    mutationFn: async (notificationId: string) => {
      const result = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId)

      if (result.error) throw result.error
    },
    onMutate: async (notificationId: string) => {
      // Cancel outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({
        queryKey: ['notifications', 'list', userId],
      })
      await queryClient.cancelQueries({
        queryKey: ['notifications', 'unread-count', userId],
      })

      // Snapshot previous values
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

      // Optimistically update the list
      if (previousList) {
        queryClient.setQueryData<Notification[]>(
          ['notifications', 'list', userId],
          previousList.map((n) =>
            n.id === notificationId
              ? { ...n, read_at: new Date().toISOString() }
              : n,
          ),
        )
      }

      // Optimistically decrement the count
      if (typeof previousCount === 'number' && previousCount > 0) {
        queryClient.setQueryData<number>(
          ['notifications', 'unread-count', userId],
          previousCount - 1,
        )
      }

      return { previousList, previousCount }
    },
    onError: (_err, _notificationId, context) => {
      // Roll back on error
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
