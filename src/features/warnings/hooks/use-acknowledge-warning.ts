import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'

export function useAcknowledgeWarning() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (warningId: string) => {
      const result = await supabase
        .from('warnings')
        .update({ acknowledged_at: new Date().toISOString() })
        .eq('id', warningId)

      if (result.error) throw result.error
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['warnings'] })
    },
  })
}
