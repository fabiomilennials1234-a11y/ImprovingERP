import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/shared/lib/supabase'
import { useCurrentUser } from '@/features/auth/hooks'
import type { EntryType, PontualEntry } from '../types'

const PONTUAL_ENTRIES_KEY = ['pontual_entries'] as const

export function usePontualEntries(month: string) {
  const user = useCurrentUser()

  // month is 'YYYY-MM-01', compute next month start
  const monthStart = month
  const date = new Date(month)
  date.setMonth(date.getMonth() + 1)
  const nextMonthStart = date.toISOString().slice(0, 10)

  return useQuery({
    queryKey: [...PONTUAL_ENTRIES_KEY, month, user?.id],
    queryFn: async () => {
      const result = await supabase
        .from('pontual_entries')
        .select('*, category:expense_categories(id, name)')
        .gte('date', monthStart)
        .lt('date', nextMonthStart)
        .order('date', { ascending: false })

      if (result.error) throw result.error
      return result.data as PontualEntry[]
    },
    enabled: Boolean(user?.id),
  })
}

export function useCreatePontualEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: {
      type: EntryType
      description: string
      value: number
      date: string
      category_id: string | null
    }) => {
      const result = await supabase
        .from('pontual_entries')
        .insert(input)
        .select('*, category:expense_categories(id, name)')
        .single()

      if (result.error) throw result.error
      return result.data as PontualEntry
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PONTUAL_ENTRIES_KEY })
    },
  })
}

export function useDeletePontualEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await supabase
        .from('pontual_entries')
        .delete()
        .eq('id', id)

      if (result.error) throw result.error
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PONTUAL_ENTRIES_KEY })
    },
  })
}
