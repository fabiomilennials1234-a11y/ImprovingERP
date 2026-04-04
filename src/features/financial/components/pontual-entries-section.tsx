import { useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Trash2 } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { PontualEntry } from '../types'

interface PontualEntriesSectionProps {
  entries: PontualEntry[]
  onDelete: (id: string) => void
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export function PontualEntriesSection({
  entries,
  onDelete,
}: PontualEntriesSectionProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  function handleDeleteClick(id: string) {
    if (confirmingId === id) {
      onDelete(id)
      setConfirmingId(null)
    } else {
      setConfirmingId(id)
    }
  }

  return (
    <section>
      <h3 className="text-foreground mb-3 text-sm font-semibold">
        Lançamentos Pontuais
      </h3>

      {entries.length === 0 ? (
        <p className="text-foreground-muted py-4 text-center text-sm">
          Nenhum lançamento neste mês
        </p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => {
            const isIncome = entry.type === 'income'

            return (
              <div
                key={entry.id}
                className="bg-surface border-border flex items-center justify-between rounded-lg border px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-xs font-medium',
                      isIncome
                        ? 'bg-success-muted text-success'
                        : 'bg-danger-muted text-danger',
                    )}
                  >
                    {isIncome ? 'Entrada' : 'Saída'}
                  </span>

                  <div>
                    <span className="text-foreground text-sm font-medium">
                      {entry.description}
                    </span>
                    {entry.category?.name && (
                      <span className="bg-surface-raised text-foreground-muted ml-2 rounded-md px-2 py-0.5 text-xs">
                        {entry.category.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-foreground-muted text-xs">
                    {format(new Date(entry.date), 'dd MMM', { locale: ptBR })}
                  </span>
                  <span
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      isIncome ? 'text-success' : 'text-danger',
                    )}
                  >
                    {formatBRL(entry.value)}
                  </span>
                  <button
                    type="button"
                    onClick={() => { handleDeleteClick(entry.id) }}
                    onBlur={() => { setConfirmingId(null) }}
                    className={cn(
                      'rounded-md p-1 transition',
                      confirmingId === entry.id
                        ? 'text-danger'
                        : 'text-foreground-muted hover:text-danger',
                    )}
                    title={
                      confirmingId === entry.id
                        ? 'Clique novamente para confirmar'
                        : 'Excluir'
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
