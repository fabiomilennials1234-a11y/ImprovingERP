import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateFixedExpense } from '../hooks'
import { CategorySelector } from './category-selector'

export function FixedExpenseDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const createFixedExpense = useCreateFixedExpense()

  function resetForm() {
    setName('')
    setValue('')
    setCategoryId(null)
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!name.trim()) return

    const parsedValue = parseFloat(value)
    if (isNaN(parsedValue) || parsedValue <= 0) return

    createFixedExpense.mutate(
      {
        name: name.trim(),
        value: parsedValue,
        category_id: categoryId,
      },
      {
        onSuccess: () => {
          toast.success('Despesa fixa cadastrada')
          resetForm()
          setOpen(false)
        },
        onError: () => {
          toast.error('Erro ao cadastrar despesa fixa')
        },
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-surface border-border hover:bg-surface-raised flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-foreground transition">
          <Plus size={16} />
          Nova Despesa Fixa
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Nova Despesa Fixa
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="fixed-expense-name"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Nome
              </label>
              <input
                id="fixed-expense-name"
                type="text"
                required
                value={name}
                onChange={(e) => { setName(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Ex: Aluguel, Servidor AWS"
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="fixed-expense-value"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Valor (R$)
              </label>
              <input
                id="fixed-expense-value"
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
                  !name.trim() ||
                  !value ||
                  createFixedExpense.isPending
                }
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {createFixedExpense.isPending && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                Cadastrar
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
