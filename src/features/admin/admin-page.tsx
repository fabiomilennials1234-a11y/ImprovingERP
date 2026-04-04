import { useState } from 'react'
import { Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/shared/lib/cn'
import { ROLE_LABELS } from '@/shared/lib/constants'
import { useCurrentUser } from '@/features/auth/hooks'
import type { User, UserRole } from '@/shared/types'
import { useAllUsers, useDeleteUser } from './hooks'
import { CreateUserDialog } from './components/create-user-dialog'

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  admin: 'bg-accent-muted text-accent',
  redator: 'bg-info-muted text-info',
  filmmaker: 'bg-info-muted text-info',
  editor: 'bg-info-muted text-info',
  cliente: 'bg-surface-raised text-foreground-muted',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function AdminPage() {
  const currentUser = useCurrentUser()
  const { data: users, isLoading, error, refetch } = useAllUsers()
  const deleteUser = useDeleteUser()
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  function handleDelete(userId: string) {
    deleteUser.mutate(userId, {
      onSuccess: () => {
        toast.success('Usuario excluido')
        setConfirmingId(null)
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Erro ao excluir')
        setConfirmingId(null)
      },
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
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-danger text-sm font-medium">
          Erro ao carregar usuarios: {error.message}
        </p>
        <button
          type="button"
          onClick={() => { void refetch() }}
          className="bg-surface-raised text-foreground hover:bg-surface-raised/80 rounded-lg px-4 py-2 text-sm font-medium transition"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-foreground text-xl font-semibold tracking-tight">
            Usuários
          </h1>
          <p className="text-foreground-muted mt-1 text-sm">
            Gerencie os colaboradores e suas permissões
          </p>
        </div>
        <CreateUserDialog />
      </div>

      {/* Users table */}
      {users && users.length > 0 ? (
        <div className="bg-surface border-border overflow-hidden rounded-xl border">
          <table className="w-full">
            <thead>
              <tr className="border-border border-b">
                <th className="text-foreground-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                  Nome
                </th>
                <th className="text-foreground-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                  Email
                </th>
                <th className="text-foreground-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                  Função
                </th>
                <th className="text-foreground-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                  Status
                </th>
                <th className="text-foreground-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                  Criado em
                </th>
                <th className="px-4 py-3 text-right text-xs">
                  <span className="sr-only">Acoes</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  isConfirming={confirmingId === user.id}
                  isDeleting={deleteUser.isPending && confirmingId === user.id}
                  onConfirmDelete={() => { setConfirmingId(user.id) }}
                  onCancelDelete={() => { setConfirmingId(null) }}
                  onDelete={() => { handleDelete(user.id) }}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-surface-raised mb-4 rounded-full p-4">
            <ShieldCheck size={28} className="text-foreground-subtle" />
          </div>
          <p className="text-foreground-muted text-sm font-medium">
            Nenhum usuário cadastrado
          </p>
          <p className="text-foreground-subtle mt-1 text-xs">
            Clique em &quot;Novo Usuário&quot; para começar
          </p>
        </div>
      )}
    </div>
  )
}

interface UserRowProps {
  user: User
  isSelf: boolean
  isConfirming: boolean
  isDeleting: boolean
  onConfirmDelete: () => void
  onCancelDelete: () => void
  onDelete: () => void
}

function UserRow({ user, isSelf, isConfirming, isDeleting, onConfirmDelete, onCancelDelete, onDelete }: UserRowProps) {
  return (
    <tr className="hover:bg-surface-raised/50 transition-colors">
      <td className="px-4 py-3">
        <span className="text-foreground text-sm font-medium">
          {user.full_name}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="text-foreground-muted text-sm">{user.email}</span>
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            'inline-block rounded-md px-2 py-0.5 text-xs font-semibold',
            ROLE_BADGE_STYLES[user.role],
          )}
        >
          {ROLE_LABELS[user.role]}
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            'inline-block rounded-md px-2 py-0.5 text-xs font-semibold',
            user.is_active
              ? 'bg-success-muted text-success'
              : 'bg-surface-raised text-foreground-subtle',
          )}
        >
          {user.is_active ? 'Ativo' : 'Inativo'}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="text-foreground-subtle text-sm">
          {formatDate(user.created_at)}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        {isSelf ? (
          <span className="text-foreground-subtle text-xs">Voce</span>
        ) : isConfirming ? (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              className="bg-danger hover:bg-danger/80 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-white transition disabled:opacity-50"
            >
              {isDeleting ? (
                <Loader2 size={12} className="animate-spin" />
              ) : null}
              Confirmar
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              disabled={isDeleting}
              className="text-foreground-muted hover:text-foreground rounded-md px-2 py-1.5 text-xs font-medium transition"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onConfirmDelete}
            className="text-foreground-subtle hover:text-danger rounded-md p-1.5 transition"
            title="Excluir usuario"
          >
            <Trash2 size={14} />
          </button>
        )}
      </td>
    </tr>
  )
}
