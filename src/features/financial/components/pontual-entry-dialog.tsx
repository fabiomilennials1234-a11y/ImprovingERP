import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/shared/lib/cn'
import { useCreatePontualEntry } from '../hooks'
import type { EntryType } from '../types'
import { CategorySelector } from './category-selector'

export function PontualEntryDialog() {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<EntryType>('expense')
  const [description, setDescription] = useState('')
  const [value, setValue] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const createEntry = useCreatePontualEntry()

  function resetForm() {
    setType('expense')
    setDescription('')
    setValue('')
    setDate(new Date().toISOString().slice(0, 10))
    setCategoryId(null)
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!description.trim()) return

    const parsedValue = parseFloat(value)
    if (isNaN(parsedValue) || parsedValue <= 0) return

    createEntry.mutate(
      {
        type,
        description: description.trim(),
        value: parsedValue,
        date,
        category_id: categoryId,
      },
      {
        onSuccess: () => {
          toast.success(
            type === 'income' ? 'Entrada registrada' : 'Saída registrada',
          )
          resetForm()
          setOpen(false)
        },
        onError: () => {
          toast.error('Erro ao registrar lançamento')
        },
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition">
          <Plus size={16} />
          Novo Lançamento
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Novo Lançamento
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type toggle */}
            <div>
              <label className="text-foreground-muted mb-1.5 block text-sm font-medium">
                Tipo
              </label>
              <div className="bg-background border-border flex rounded-lg border p-1">
                <button
                  type="button"
                  onClick={() => { setType('income') }}
                  className={cn(
                    'flex-1 rounded-md px-3 py-2 text-sm font-medium transition',
                    type === 'income'
                      ? 'bg-success-muted text-success'
                      : 'text-foreground-muted hover:text-foreground',
                  )}
                >
                  Entrada
                </button>
                <button
                  type="button"
                  onClick={() => { setType('expense') }}
                  className={cn(
                    'flex-1 rounded-md px-3 py-2 text-sm font-medium transition',
                    type === 'expense'
                      ? 'bg-danger-muted text-danger'
                      : 'text-foreground-muted hover:text-foreground',
                  )}
                >
                  Saída
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="pontual-description"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Descrição
              </label>
              <input
                id="pontual-description"
                type="text"
                required
                value={description}
                onChange={(e) => { setDescription(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Descrição do lançamento"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="pontual-value"
                  className="text-foreground-muted mb-1.5 block text-sm font-medium"
                >
                  Valor (R$)
                </label>
                <input
                  id="pontual-value"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={value}
                  onChange={(e) => { setValue(e.target.value) }}
                  className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                  placeholder="0,00"
                />
              </div>

              <div>
                <label
                  htmlFor="pontual-date"
                  className="text-foreground-muted mb-1.5 block text-sm font-medium"
                >
                  Data
                </label>
                <input
                  id="pontual-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => { setDate(e.target.value) }}
                  className="bg-background border-border text-foreground focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                />
              </div>
            </div>

            <div>
              <label className="text-foreground-muted mb-1.5 block text-sm font-medium">
                Categoria
              </label>
              <CategorySelector value={categoryId} onChange={setCategoryId} />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={
                  !description.trim() ||
                  !value ||
                  createEntry.isPending
                }
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {createEntry.isPending && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Registrar
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
