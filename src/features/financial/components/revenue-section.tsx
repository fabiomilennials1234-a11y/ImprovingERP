import { useState } from 'react'
import { Pencil, Check, X } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { MonthlySummary } from '../types'

interface RevenueSectionProps {
  clientRevenues: MonthlySummary['clientRevenues']
  pontualIncome: number
  month: string
  onOverride: (clientId: string, value: number, notes: string) => void
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

interface InlineOverrideState {
  clientId: string
  value: string
  notes: string
}

export function RevenueSection({
  clientRevenues,
  pontualIncome,
  month: _month,
  onOverride,
}: RevenueSectionProps) {
  const [editing, setEditing] = useState<InlineOverrideState | null>(null)

  function startEditing(clientId: string, currentValue: number) {
    setEditing({
      clientId,
      value: String(currentValue),
      notes: '',
    })
  }

  function confirmOverride() {
    if (!editing) return
    const parsedValue = parseFloat(editing.value)
    if (isNaN(parsedValue) || parsedValue < 0) return
    onOverride(editing.clientId, parsedValue, editing.notes)
    setEditing(null)
  }

  function cancelEditing() {
    setEditing(null)
  }

  return (
    <section>
      <h3 className="text-foreground mb-3 text-sm font-semibold">Receitas</h3>

      <div className="space-y-2">
        {clientRevenues.map((cr) => (
          <div
            key={cr.clientId}
            className="bg-surface border-border flex items-center justify-between rounded-lg border px-4 py-3"
          >
            {editing?.clientId === cr.clientId ? (
              <div className="flex w-full items-center gap-3">
                <span className="text-foreground text-sm font-medium">
                  {cr.clientName}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editing.value}
                  onChange={(e) => { setEditing({ ...editing, value: e.target.value }) }}
                  className="bg-background border-border text-foreground focus:border-accent focus:ring-accent/20 w-28 rounded-lg border px-2 py-1.5 text-sm outline-none transition focus:ring-2"
                  autoFocus
                />
                <input
                  type="text"
                  placeholder="Nota (opcional)"
                  value={editing.notes}
                  onChange={(e) => { setEditing({ ...editing, notes: e.target.value }) }}
                  className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 flex-1 rounded-lg border px-2 py-1.5 text-sm outline-none transition focus:ring-2"
                />
                <button
                  type="button"
                  onClick={confirmOverride}
                  className="text-success hover:text-success/80 rounded-md p-1 transition"
                >
                  <Check size={16} />
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="text-foreground-muted hover:text-foreground rounded-md p-1 transition"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-foreground text-sm font-medium">
                    {cr.clientName}
                  </span>
                  {cr.isOverridden && (
                    <span className="bg-accent-muted text-accent rounded-md px-1.5 py-0.5 text-xs font-medium">
                      Ajustado
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    'text-sm font-semibold tabular-nums',
                    cr.isOverridden ? 'text-accent' : 'text-foreground',
                  )}>
                    {formatBRL(cr.value)}
                  </span>
                  <button
                    type="button"
                    onClick={() => { startEditing(cr.clientId, cr.value) }}
                    className="text-foreground-muted hover:text-foreground rounded-md p-1 transition"
                    title="Ajustar valor"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}

        {pontualIncome > 0 && (
          <div className="bg-surface border-border flex items-center justify-between rounded-lg border px-4 py-3">
            <span className="text-foreground-muted text-sm">
              Entradas pontuais
            </span>
            <span className="text-success text-sm font-semibold tabular-nums">
              {formatBRL(pontualIncome)}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
