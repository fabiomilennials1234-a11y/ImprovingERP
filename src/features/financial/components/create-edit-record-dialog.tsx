import { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { cn } from '@/shared/lib/cn'
import type { FinancialRecord, BonusItem, PenaltyItem } from '@/shared/types'
import { useCreateRecord, useUpdateRecord } from '../hooks'

interface CreateEditRecordDialogProps {
  userId: string
  record?: FinancialRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const INPUT_CLASS = cn(
  'bg-background border-border text-foreground placeholder:text-foreground-subtle',
  'focus:border-accent focus:ring-accent/20',
  'w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2',
)

const LABEL_CLASS = 'text-foreground-muted mb-1.5 block text-sm font-medium'

export function CreateEditRecordDialog({
  userId,
  record,
  open,
  onOpenChange,
}: CreateEditRecordDialogProps) {
  const isEditing = record != null

  const [month, setMonth] = useState('')
  const [baseValue, setBaseValue] = useState('')
  const [bonuses, setBonuses] = useState<BonusItem[]>([])
  const [penalties, setPenalties] = useState<PenaltyItem[]>([])
  const [paymentDate, setPaymentDate] = useState('')

  const createRecord = useCreateRecord()
  const updateRecord = useUpdateRecord()

  const isPending = createRecord.isPending || updateRecord.isPending

  // Sync form state when record changes or dialog opens
  useEffect(() => {
    if (open) {
      setMonth(record?.month ? record.month.slice(0, 7) : '')
      setBaseValue(record?.base_value != null ? String(record.base_value) : '')
      setBonuses(record?.bonuses ?? [])
      setPenalties(record?.penalties ?? [])
      setPaymentDate(record?.payment_date ?? '')
    }
  }, [open, record])

  function resetForm() {
    setMonth('')
    setBaseValue('')
    setBonuses([])
    setPenalties([])
    setPaymentDate('')
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()

    const parsedBase = parseFloat(baseValue)
    if (Number.isNaN(parsedBase) || parsedBase < 0) {
      toast.error('Valor base inválido')
      return
    }

    if (isEditing) {
      updateRecord.mutate(
        {
          id: record.id,
          base_value: parsedBase,
          bonuses,
          penalties,
          payment_date: paymentDate || null,
        },
        {
          onSuccess: () => {
            toast.success('Registro atualizado')
            resetForm()
            onOpenChange(false)
          },
          onError: () => {
            toast.error('Erro ao atualizar registro')
          },
        },
      )
    } else {
      if (!month) {
        toast.error('Selecione o mês')
        return
      }

      createRecord.mutate(
        {
          user_id: userId,
          month: `${month}-01`,
          base_value: parsedBase,
          bonuses,
          penalties,
          payment_date: paymentDate || null,
        },
        {
          onSuccess: () => {
            toast.success('Registro criado')
            resetForm()
            onOpenChange(false)
          },
          onError: () => {
            toast.error('Erro ao criar registro')
          },
        },
      )
    }
  }

  // ── Bonus helpers ──

  function addBonus() {
    setBonuses((prev) => [...prev, { description: '', value: 0 }])
  }

  function updateBonus(index: number, field: keyof BonusItem, raw: string) {
    setBonuses((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item
        if (field === 'value') return { ...item, value: parseFloat(raw) || 0 }
        return { ...item, [field]: raw }
      }),
    )
  }

  function removeBonus(index: number) {
    setBonuses((prev) => prev.filter((_, i) => i !== index))
  }

  // ── Penalty helpers ──

  function addPenalty() {
    setPenalties((prev) => [...prev, { description: '', value: 0 }])
  }

  function updatePenalty(index: number, field: keyof PenaltyItem, raw: string) {
    setPenalties((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item
        if (field === 'value') return { ...item, value: parseFloat(raw) || 0 }
        return { ...item, [field]: raw }
      }),
    )
  }

  function removePenalty(index: number) {
    setPenalties((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              {isEditing ? 'Editar Registro' : 'Novo Registro'}
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Month picker — only on create */}
            {!isEditing && (
              <div>
                <label htmlFor="record-month" className={LABEL_CLASS}>
                  Mês
                </label>
                <input
                  id="record-month"
                  type="month"
                  required
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value)
                  }}
                  className={INPUT_CLASS}
                  autoFocus
                />
              </div>
            )}

            {/* Base value */}
            <div>
              <label htmlFor="record-base" className={LABEL_CLASS}>
                Valor base
              </label>
              <div className="relative">
                <span className="text-foreground-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
                  R$
                </span>
                <input
                  id="record-base"
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  value={baseValue}
                  onChange={(e) => {
                    setBaseValue(e.target.value)
                  }}
                  className={cn(INPUT_CLASS, 'pl-9')}
                  placeholder="0,00"
                  autoFocus={isEditing}
                />
              </div>
            </div>

            {/* Bonuses */}
            <fieldset className="space-y-2">
              <legend className={LABEL_CLASS}>Bônus</legend>

              {bonuses.map((bonus, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Descrição"
                    value={bonus.description}
                    onChange={(e) => {
                      updateBonus(index, 'description', e.target.value)
                    }}
                    className={cn(INPUT_CLASS, 'flex-1')}
                  />
                  <div className="relative w-28 shrink-0">
                    <span className="text-foreground-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={bonus.value || ''}
                      onChange={(e) => {
                        updateBonus(index, 'value', e.target.value)
                      }}
                      className={cn(INPUT_CLASS, 'pl-9')}
                      placeholder="0"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeBonus(index)
                    }}
                    className="text-foreground-subtle hover:text-red-400 shrink-0 rounded-md p-1.5 transition"
                    aria-label="Remover bônus"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={addBonus}
                className="text-accent hover:text-accent-hover flex items-center gap-1 text-sm font-medium transition"
              >
                <Plus size={14} />
                Adicionar bonus
              </button>
            </fieldset>

            {/* Penalties */}
            <fieldset className="space-y-2">
              <legend className={LABEL_CLASS}>Penalidades</legend>

              {penalties.map((penalty, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Descrição"
                    value={penalty.description}
                    onChange={(e) => {
                      updatePenalty(index, 'description', e.target.value)
                    }}
                    className={cn(INPUT_CLASS, 'flex-1')}
                  />
                  <div className="relative w-28 shrink-0">
                    <span className="text-foreground-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={penalty.value || ''}
                      onChange={(e) => {
                        updatePenalty(index, 'value', e.target.value)
                      }}
                      className={cn(INPUT_CLASS, 'pl-9')}
                      placeholder="0"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removePenalty(index)
                    }}
                    className="text-foreground-subtle hover:text-red-400 shrink-0 rounded-md p-1.5 transition"
                    aria-label="Remover penalidade"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={addPenalty}
                className="text-accent hover:text-accent-hover flex items-center gap-1 text-sm font-medium transition"
              >
                <Plus size={14} />
                Adicionar penalidade
              </button>
            </fieldset>

            {/* Payment date */}
            <div>
              <label htmlFor="record-payment-date" className={LABEL_CLASS}>
                Data de pagamento{' '}
                <span className="text-foreground-subtle font-normal">(opcional)</span>
              </label>
              <input
                id="record-payment-date"
                type="date"
                value={paymentDate}
                onChange={(e) => {
                  setPaymentDate(e.target.value)
                }}
                className={INPUT_CLASS}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-black transition disabled:opacity-50"
              >
                {isPending && <Loader2 size={14} className="animate-spin" />}
                {isEditing ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
