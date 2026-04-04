import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'

export function useDeleteUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (userId: string) => {
      const result = await supabase.functions.invoke('delete-user', {
        body: { user_id: userId },
      })

      if (result.error) throw result.error

      const data = result.data as { error?: string; success?: boolean } | null
      if (data?.error) throw new Error(data.error)

      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
  })
}
