import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { ExpenseCategory } from '../types'

const CATEGORIES_KEY = ['expense_categories'] as const

export function useCategories() {
  const user = useCurrentUser()

  return useQuery({
    queryKey: [...CATEGORIES_KEY, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('expense_categories')
        .select('*')
        .order('is_predefined', { ascending: false })
        .order('name')

      if (result.error) throw result.error
      return result.data as ExpenseCategory[]
    },
    enabled: Boolean(user?.id),
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (name: string) => {
      const result = await supabase
        .from('expense_categories')
        .insert({ name, is_predefined: false })
        .select()
        .single()

      if (result.error) throw result.error
      return result.data as ExpenseCategory
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY })
    },
  })
}
