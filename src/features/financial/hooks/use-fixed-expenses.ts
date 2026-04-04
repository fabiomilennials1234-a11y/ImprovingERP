import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { FixedExpense } from '../types'

const FIXED_EXPENSES_KEY = ['fixed_expenses'] as const

export function useFixedExpenses() {
  const user = useCurrentUser()

  return useQuery({
    queryKey: [...FIXED_EXPENSES_KEY, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('fixed_expenses')
        .select('*, category:expense_categories(id, name)')
        .order('created_at')

      if (result.error) throw result.error
      return result.data as FixedExpense[]
    },
    enabled: Boolean(user?.id),
  })
}

export function useCreateFixedExpense() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: {
      name: string
      value: number
      category_id: string | null
    }) => {
      const result = await supabase
        .from('fixed_expenses')
        .insert(input)
        .select('*, category:expense_categories(id, name)')
        .single()

      if (result.error) throw result.error
      return result.data as FixedExpense
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FIXED_EXPENSES_KEY })
    },
  })
}

export function useToggleFixedExpense() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      currentActive,
    }: {
      id: string
      currentActive: boolean
    }) => {
      const result = await supabase
        .from('fixed_expenses')
        .update({ is_active: !currentActive })
        .eq('id', id)
        .select('*, category:expense_categories(id, name)')
        .single()

      if (result.error) throw result.error
      return result.data as FixedExpense
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FIXED_EXPENSES_KEY })
    },
  })
}
