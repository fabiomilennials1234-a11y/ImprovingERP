import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { Feedback } from '@/shared/types'

interface SubmitFeedbackInput {
  project_id: string
  client_id: string
  rating: number
  text: string | null
}

export function useSubmitFeedback() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: SubmitFeedbackInput) => {
      if (!user?.id) throw new Error('User not authenticated')

      const result = await supabase
        .from('feedbacks')
        .insert({
          project_id: input.project_id,
          client_id: input.client_id,
          rating: input.rating,
          text: input.text,
        })
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as unknown as Feedback
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portal', 'feedbacks'] })
      void queryClient.invalidateQueries({
        queryKey: ['portal', 'completed-projects'],
      })
    },
  })
}
