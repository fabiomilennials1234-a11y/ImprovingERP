import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { ApprovalWithCard } from '../types'

const APPROVAL_HISTORY_KEY = (userId: string) =>
  ['portal', 'approval-history', userId] as const

export function useApprovalHistory() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: APPROVAL_HISTORY_KEY(userId),
    queryFn: async (): Promise<ApprovalWithCard[]> => {
      const result = await supabase
        .from('approvals')
        .select(
          '*, card:kanban_cards!card_id(id, pipeline_type, stage, project:projects!project_id(id, title, client:clients!client_id(id, name)))',
        )
        .eq('approver_id', userId)
        .eq('approver_role', 'cliente')
        .neq('status', 'pending')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as unknown as ApprovalWithCard[]
    },
    enabled: Boolean(user?.id),
  })
}
