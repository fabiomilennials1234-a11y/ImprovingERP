import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import { WARNING_LEVEL_LABELS } from '../types'
import type { Warning, WarningLevel } from '@/shared/types'

interface IssueWarningInput {
  userId: string
  level: WarningLevel
  justification: string
}

export function useIssueWarning() {
  const currentUser = useCurrentUser()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: IssueWarningInput) => {
      const adminId = currentUser?.id
      if (!adminId) throw new Error('User not authenticated')

      // 1. Insert warning
      const warningResult = await supabase
        .from('warnings')
        .insert({
          user_id: input.userId,
          issued_by: adminId,
          level: input.level,
          justification: input.justification,
        })
        .select()
        .single()

      if (warningResult.error) throw warningResult.error

      // 2. Create notification for the warned user
      const notificationResult = await supabase
        .from('notifications')
        .insert({
          user_id: input.userId,
          type: 'warning_issued',
          title: WARNING_LEVEL_LABELS[input.level],
          body: input.justification,
          data: { warning_level: input.level },
        })

      if (notificationResult.error) throw notificationResult.error

      return warningResult.data as unknown as Warning
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['warnings'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
