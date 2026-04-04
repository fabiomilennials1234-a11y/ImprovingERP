import { useState } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Loader2, DollarSign } from 'lucide-react'
import { toast } from 'sonner'
import { useFinancialSummary, useToggleFixedExpense, useSetRevenueOverride, useDeletePontualEntry } from './hooks'
import { MonthlySummaryCard } from './components/monthly-summary-card'
import { RevenueSection } from './components/revenue-section'
import { FixedExpensesSection } from './components/fixed-expenses-section'
import { PontualEntriesSection } from './components/pontual-entries-section'
import { FixedExpenseDialog } from './components/fixed-expense-dialog'
import { PontualEntryDialog } from './components/pontual-entry-dialog'

function getMonthStart(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`
}

export function FinancialPage() {
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [expanded, setExpanded] = useState(true)

  const month = getMonthStart(currentDate)
  const { summary, isLoading, error } = useFinancialSummary(month)

  const toggleFixedExpense = useToggleFixedExpense()
  const setRevenueOverride = useSetRevenueOverride()
  const deletePontualEntry = useDeletePontualEntry()

  function goToPrevMonth() {
    setCurrentDate((d) => subMonths(d, 1))
  }

  function goToNextMonth() {
    setCurrentDate((d) => addMonths(d, 1))
  }

  function handleToggleActive(id: string, currentActive: boolean) {
    toggleFixedExpense.mutate(
      { id, currentActive },
      {
        onError: () => { toast.error('Erro ao atualizar despesa fixa') },
      },
    )
  }

  function handleOverride(clientId: string, value: number, notes: string) {
    setRevenueOverride.mutate(
      {
        client_id: clientId,
        month,
        override_value: value,
        notes: notes || null,
      },
      {
        onSuccess: () => { toast.success('Valor ajustado') },
        onError: () => { toast.error('Erro ao ajustar valor') },
      },
    )
  }

  function handleDeleteEntry(id: string) {
    deletePontualEntry.mutate(id, {
      onSuccess: () => { toast.success('Lançamento excluído') },
      onError: () => { toast.error('Erro ao excluir lançamento') },
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="text-foreground-subtle animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-danger py-10 text-center text-sm">
        Erro ao carregar financeiro: {error.message}
      </div>
    )
  }

  const monthLabel = format(currentDate, "MMMM yyyy", { locale: ptBR })
  const capitalizedMonth = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-xl font-semibold tracking-tight">
            Financeiro
          </h1>
          <p className="text-foreground-muted mt-1 text-sm">
            Controle de receitas e despesas da empresa
          </p>
        </div>

        <div className="flex items-center gap-2">
          <FixedExpenseDialog />
          <PontualEntryDialog />
        </div>
      </div>

      {/* Month navigator */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goToPrevMonth}
          className="text-foreground-muted hover:text-foreground hover:bg-surface-raised rounded-lg p-2 transition"
        >
          <ChevronLeft size={20} />
        </button>

        <span className="text-foreground min-w-[180px] text-center text-base font-semibold">
          {capitalizedMonth}
        </span>

        <button
          type="button"
          onClick={goToNextMonth}
          className="text-foreground-muted hover:text-foreground hover:bg-surface-raised rounded-lg p-2 transition"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Summary */}
      {summary ? (
        <>
          <MonthlySummaryCard
            summary={summary}
            expanded={expanded}
            onToggle={() => { setExpanded((v) => !v) }}
          />

          {expanded && (
            <div className="space-y-6">
              <RevenueSection
                clientRevenues={summary.clientRevenues}
                pontualIncome={summary.pontualIncome}
                month={month}
                onOverride={handleOverride}
              />

              <FixedExpensesSection
                expenses={summary.fixedExpenses}
                onToggleActive={handleToggleActive}
              />

              <PontualEntriesSection
                entries={summary.pontualEntries}
                onDelete={handleDeleteEntry}
              />
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <DollarSign size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            Nenhum dado financeiro disponível
          </p>
        </div>
      )}
    </div>
  )
}
