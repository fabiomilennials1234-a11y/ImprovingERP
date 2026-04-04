import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateClient } from '../hooks'

export function CreateClientDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [monthlyValue, setMonthlyValue] = useState('')
  const createClient = useCreateClient()

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!name.trim()) return

    createClient.mutate(
      {
        name: name.trim(),
        contact_email: email.trim() || null,
        monthly_value: parseFloat(monthlyValue) || 0,
        onboarding_meeting_done: false,
        onboarding_doc_url: null,
      },
      {
        onSuccess: () => {
          toast.success('Cliente cadastrado')
          setName('')
          setEmail('')
          setMonthlyValue('')
          setOpen(false)
        },
        onError: () => toast.error('Erro ao cadastrar cliente'),
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition">
          <Plus size={16} />
          Novo Cliente
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Novo Cliente
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="client-name"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Nome
              </label>
              <input
                id="client-name"
                type="text"
                required
                value={name}
                onChange={(e) => { setName(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Nome da empresa ou cliente"
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="client-email"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Email de contato{' '}
                <span className="text-foreground-subtle font-normal">
                  (opcional)
                </span>
              </label>
              <input
                id="client-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="contato@empresa.com"
              />
            </div>

            <div>
              <label
                htmlFor="client-value"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Valor mensal (R$)
              </label>
              <input
                id="client-value"
                type="number"
                min="0"
                step="0.01"
                value={monthlyValue}
                onChange={(e) => { setMonthlyValue(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="0,00"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={!name.trim() || createClient.isPending}
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {createClient.isPending && (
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
