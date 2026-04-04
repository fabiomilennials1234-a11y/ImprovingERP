import { useMemo } from 'react'
import { useClients } from '@/features/clients/hooks'
import { useFixedExpenses } from './use-fixed-expenses'
import { usePontualEntries } from './use-pontual-entries'
import { useRevenueOverrides } from './use-revenue-overrides'
import type { MonthlySummary } from '../types'

export function useFinancialSummary(month: string) {
  const clients = useClients()
  const fixedExpenses = useFixedExpenses()
  const pontualEntries = usePontualEntries(month)
  const revenueOverrides = useRevenueOverrides(month)

  const isLoading =
    clients.isLoading ||
    fixedExpenses.isLoading ||
    pontualEntries.isLoading ||
    revenueOverrides.isLoading

  const error =
    clients.error ?? fixedExpenses.error ?? pontualEntries.error ?? revenueOverrides.error

  const summary = useMemo<MonthlySummary | null>(() => {
    if (!clients.data || !fixedExpenses.data || !pontualEntries.data || !revenueOverrides.data) {
      return null
    }

    const overridesMap = new Map(
      revenueOverrides.data.map((o) => [o.client_id, o.override_value]),
    )

    // Build client revenue rows
    const clientRevenues = clients.data.map((client) => {
      const overrideValue = overridesMap.get(client.id)
      const isOverridden = overrideValue !== undefined
      return {
        clientId: client.id,
        clientName: client.name,
        value: isOverridden ? overrideValue : client.monthly_value,
        isOverridden,
      }
    })

    const totalClientRevenue = clientRevenues.reduce((sum, r) => sum + r.value, 0)

    // Pontual entries split
    const pontualIncome = pontualEntries.data
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.value, 0)

    const pontualExpense = pontualEntries.data
      .filter((e) => e.type === 'expense')
      .reduce((sum, e) => sum + e.value, 0)

    // Active fixed expenses total
    const activeFixed = fixedExpenses.data.filter((e) => e.is_active)
    const totalFixed = activeFixed.reduce((sum, e) => sum + e.value, 0)

    const totalRevenue = totalClientRevenue + pontualIncome
    const totalExpense = totalFixed + pontualExpense
    const balance = totalRevenue - totalExpense

    return {
      totalRevenue,
      totalExpense,
      balance,
      clientRevenues,
      fixedExpenses: activeFixed,
      pontualEntries: pontualEntries.data,
      pontualIncome,
      pontualExpense,
    }
  }, [clients.data, fixedExpenses.data, pontualEntries.data, revenueOverrides.data])

  return { summary, isLoading, error }
}
