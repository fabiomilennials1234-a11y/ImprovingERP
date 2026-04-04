import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Select from '@radix-ui/react-select'
import { Plus, X, Loader2, Check, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/shared/lib/cn'
import { ROLE_LABELS } from '@/shared/lib/constants'
import type { UserRole } from '@/shared/types'
import { useCreateUser } from '../hooks'

const ROLE_OPTIONS: UserRole[] = [
  'admin',
  'redator',
  'filmmaker',
  'editor',
  'cliente',
]

export function CreateUserDialog() {
  const [open, setOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('redator')
  const createUser = useCreateUser()

  function resetForm() {
    setFullName('')
    setEmail('')
    setPassword('')
    setRole('redator')
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!fullName.trim() || !email.trim() || password.length < 6) return

    createUser.mutate(
      {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
      },
      {
        onSuccess: () => {
          toast.success('Usuário criado com sucesso')
          resetForm()
          setOpen(false)
        },
        onError: (err) => {
          toast.error(
            err instanceof Error
              ? err.message
              : 'Erro ao criar usuário',
          )
        },
      },
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition">
          <Plus size={16} />
          Novo Usuário
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-surface border-border fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-foreground text-lg font-semibold">
              Novo Usuário
            </Dialog.Title>
            <Dialog.Close className="text-foreground-subtle hover:text-foreground rounded-md p-1 transition">
              <X size={18} />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome completo */}
            <div>
              <label
                htmlFor="user-full-name"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Nome completo
              </label>
              <input
                id="user-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => { setFullName(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Nome do colaborador"
                autoFocus
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="user-email"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="email@exemplo.com"
              />
            </div>

            {/* Senha */}
            <div>
              <label
                htmlFor="user-password"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Senha
              </label>
              <input
                id="user-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => { setPassword(e.target.value) }}
                className="bg-background border-border text-foreground placeholder:text-foreground-subtle focus:border-accent focus:ring-accent/20 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2"
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            {/* Role */}
            <div>
              <label
                htmlFor="user-role"
                className="text-foreground-muted mb-1.5 block text-sm font-medium"
              >
                Função
              </label>
              <Select.Root value={role} onValueChange={(v) => { setRole(v as UserRole) }}>
                <Select.Trigger
                  id="user-role"
                  className={cn(
                    'bg-background border-border text-foreground inline-flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm',
                    'outline-none transition',
                    'focus-visible:ring-accent focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black',
                  )}
                  aria-label="Função do usuário"
                >
                  <Select.Value />
                  <Select.Icon>
                    <ChevronDown size={14} className="text-foreground-muted" />
                  </Select.Icon>
                </Select.Trigger>

                <Select.Portal>
                  <Select.Content
                    className={cn(
                      'bg-surface-raised border-border z-50 overflow-hidden rounded-lg border shadow-lg',
                      'animate-in fade-in-0 zoom-in-95',
                    )}
                    position="popper"
                    sideOffset={4}
                  >
                    <Select.Viewport className="p-1">
                      {ROLE_OPTIONS.map((r) => (
                        <RoleSelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </RoleSelectItem>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close className="text-foreground-muted hover:text-foreground rounded-lg px-4 py-2.5 text-sm font-medium transition">
                Cancelar
              </Dialog.Close>
              <button
                type="submit"
                disabled={
                  !fullName.trim() ||
                  !email.trim() ||
                  password.length < 6 ||
                  createUser.isPending
                }
                className="bg-accent hover:bg-accent-hover flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:opacity-50"
              >
                {createUser.isPending && (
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

function RoleSelectItem({
  children,
  className,
  ...props
}: Select.SelectItemProps & { children: React.ReactNode }) {
  return (
    <Select.Item
      className={cn(
        'text-foreground relative flex cursor-pointer select-none items-center rounded-md px-3 py-2 pl-8 text-sm outline-none',
        'data-[highlighted]:bg-accent-muted',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-4 w-4 items-center justify-center">
        <Select.ItemIndicator>
          <Check size={14} className="text-accent" />
        </Select.ItemIndicator>
      </span>
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  )
}
