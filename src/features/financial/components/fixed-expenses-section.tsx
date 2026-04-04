import * as Switch from '@radix-ui/react-switch'
import { cn } from '@/shared/lib/cn'
import type { FixedExpense } from '../types'

interface FixedExpensesSectionProps {
  expenses: FixedExpense[]
  onToggleActive: (id: string, currentActive: boolean) => void
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export function FixedExpensesSection({
  expenses,
  onToggleActive,
}: FixedExpensesSectionProps) {
  return (
    <section>
      <h3 className="text-foreground mb-3 text-sm font-semibold">
        Despesas Fixas
      </h3>

      {expenses.length === 0 ? (
        <p className="text-foreground-muted py-4 text-center text-sm">
          Nenhuma despesa fixa cadastrada
        </p>
      ) : (
        <div className="space-y-2">
          {expenses.map((expense) => (
            <div
              key={expense.id}
              className={cn(
                'bg-surface border-border flex items-center justify-between rounded-lg border px-4 py-3',
                !expense.is_active && 'opacity-50',
              )}
            >
              <div className="flex items-center gap-3">
                <Switch.Root
                  checked={expense.is_active}
                  onCheckedChange={() => { onToggleActive(expense.id, expense.is_active) }}
                  className="bg-surface-raised data-[state=checked]:bg-accent relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition"
                >
                  <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[18px]" />
                </Switch.Root>

                <div>
                  <span className="text-foreground text-sm font-medium">
                    {expense.name}
                  </span>
                  {expense.category?.name && (
                    <span className="bg-surface-raised text-foreground-muted ml-2 rounded-md px-2 py-0.5 text-xs">
                      {expense.category.name}
                    </span>
                  )}
                </div>
              </div>

              <span className="text-danger text-sm font-semibold tabular-nums">
                {formatBRL(expense.value)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
