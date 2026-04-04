import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Feedback } from '@/shared/types'

export interface FeedbackWithProject extends Feedback {
  project: {
    id: string
    title: string
  }
}

const MY_FEEDBACKS_KEY = (userId: string) =>
  ['portal', 'feedbacks', userId] as const

export function useMyFeedbacks() {
  const user = useCurrentUser()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: MY_FEEDBACKS_KEY(userId),
    // RLS policy 'feedbacks_client_select' scopes results to current user's client
    queryFn: async (): Promise<FeedbackWithProject[]> => {
      const result = await supabase
        .from('feedbacks')
        .select('*, project:projects!project_id(id, title)')
        .order('created_at', { ascending: false })

      if (result.error) throw result.error
      return result.data as unknown as FeedbackWithProject[]
    },
    enabled: Boolean(user?.id),
  })
}
