import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import type { UserRole } from '@/shared/types'

interface CreateUserInput {
  email: string
  password: string
  full_name: string
  role: UserRole
}

interface CreateUserResponse {
  error?: string
  user?: Record<string, unknown>
}

export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateUserInput) => {
      const result = await supabase.functions.invoke('create-user', {
        body: input,
      })

      if (result.error) throw result.error
      const data = result.data as CreateUserResponse | null
      if (data?.error) throw new Error(data.error)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
  })
}
