export type EntryType = 'income' | 'expense'

export interface ExpenseCategory {
  id: string
  name: string
  is_predefined: boolean
  created_at: string
}

export interface FixedExpense {
  id: string
  name: string
  value: number
  category_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  category?: ExpenseCategory | null
}

export interface PontualEntry {
  id: string
  type: EntryType
  description: string
  value: number
  date: string
  category_id: string | null
  created_at: string
  category?: ExpenseCategory | null
}

export interface RevenueOverride {
  id: string
  client_id: string
  month: string
  override_value: number
  notes: string | null
  created_at: string
}

export interface MonthlySummary {
  totalRevenue: number
  totalExpense: number
  balance: number
  clientRevenues: Array<{
    clientId: string
    clientName: string
    value: number
    isOverridden: boolean
  }>
  fixedExpenses: FixedExpense[]
  pontualEntries: PontualEntry[]
  pontualIncome: number
  pontualExpense: number
}
